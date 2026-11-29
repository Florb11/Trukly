import test from "node:test";
import assert from "node:assert/strict";
import { createNotificationsApi } from "../src/utils/notificationsApi.js";

const response = (data, status = 200) => ({ respuesta: { ok: status < 400, status }, data });
const history = Array.from({ length: 23 }, (_, index) => ({
  id_notificacion: index + 1,
  titulo: `Viaje ${index + 1}`,
  mensaje: index % 5 === 0 ? "Revisión de frenos 100%" : "Actualización del viaje",
  leida: index % 3 === 0,
  fecha_hora: `2026-11-${String(29 - index).padStart(2, "0")} 10:00:00`,
}));
const defaults = { pagina: 1, por_pagina: 10, estado: "todas", orden: "recientes", buscar: "", mes: "" };

function legacyServer(failReadId) {
  let items = history.map((item) => ({ ...item }));
  const calls = [];
  const request = async (input, options = {}) => {
    const url = new URL(input, "https://test.invalid");
    calls.push({ path: url.pathname, method: options.method || "GET" });
    if (url.pathname.endsWith("/resumen") || url.pathname.endsWith("/leidas")) return response({}, 404);
    if (options.method === "PUT") {
      const id = Number(url.pathname.split("/").at(-2));
      if (id === failReadId) return response({ mensaje: "No se pudo guardar" }, 500);
      items = items.map((item) => item.id_notificacion === id ? { ...item, leida: true } : item);
      return response({ notificacion: items.find((item) => item.id_notificacion === id) });
    }
    return response({ notificaciones: items });
  };
  return { api: createNotificationsApi(request, "https://test.invalid"), calls };
}

test("servidor publicado anterior: se detecta sin consultar rutas que no existen", async () => {
  const { api, calls } = legacyServer();
  const [summary, page] = await Promise.all([api.getSummary(), api.list(defaults)]);
  assert.deepEqual(summary.resumen, { total: 23, sin_leer: 15, leidas: 8 });
  assert.equal(page.notificaciones.length, 10);
  assert.equal(page.paginacion.total, 23);
  assert.equal(summary.ultima_notificacion.id_notificacion, 2);
  assert.ok(calls.every((call) => call.path === "/api/notificaciones"));
});

test("un servidor cuyo preflight rechaza las rutas nuevas carga lista y contadores", async () => {
  const calls = [];
  const api = createNotificationsApi(async (input) => {
    const url = new URL(input, "https://test.invalid");
    calls.push(url.pathname);
    // Así se manifiesta en fetch un OPTIONS 404: no hay respuesta HTTP disponible.
    if (url.pathname !== "/api/notificaciones") throw new TypeError("Failed to fetch");
    return response({ notificaciones: history });
  }, "https://test.invalid", { retryDelays: [] });
  const [summary, page] = await Promise.all([api.getSummary(), api.list(defaults)]);
  assert.deepEqual(summary.resumen, { total: 23, sin_leer: 15, leidas: 8 });
  assert.equal(page.paginacion.total, 23);
  assert.equal(calls.length, 2);
  assert.ok(calls.every((path) => path === "/api/notificaciones"));
});

test("sin paginación en la respuesta, se filtra todo el historial antes de paginar", async () => {
  const { api } = legacyServer();
  const page = await api.list({ ...defaults, estado: "sin_leer", buscar: " FRENOS ", por_pagina: 2 });
  assert.deepEqual(page.paginacion, { pagina: 1, por_pagina: 2, total: 3, total_paginas: 2 });
  assert.deepEqual(page.notificaciones.map((item) => item.id_notificacion), [6, 11]);
  const next = await api.list({ ...defaults, estado: "sin_leer", buscar: "frenos", por_pagina: 2, pagina: 2 });
  assert.deepEqual(next.notificaciones.map((item) => item.id_notificacion), [21]);
  assert.deepEqual((await api.getSummary()).resumen, { total: 23, sin_leer: 15, leidas: 8 });
});

test("las tres pestañas distinguen leídas y pendientes, incluso con fechas anteriores", async () => {
  const { api } = legacyServer();
  for (const [estado, total] of [["todas", 23], ["sin_leer", 15], ["leidas", 8]]) {
    const page = await api.list({ ...defaults, estado, por_pagina: 50 });
    assert.equal(page.paginacion.total, total);
    assert.equal(page.notificaciones.length, total);
    if (estado !== "todas") assert.ok(page.notificaciones.every((item) => Boolean(item.leida) === (estado === "leidas")));
  }
  const november = await api.list({ ...defaults, mes: "2026-11", orden: "antiguas" });
  assert.equal(november.paginacion.total, 23);
  assert.deepEqual(november.notificaciones.slice(0, 2).map((item) => item.id_notificacion), [23, 22]);
  assert.equal(november.notificaciones[0].fecha_iso, "2026-11-07T10:00:00");
  const october = await api.list({ ...defaults, mes: "2026-10", pagina: 5 });
  assert.deepEqual(october.notificaciones, []);
  assert.equal(october.paginacion.pagina, 1);
});

test("búsqueda literal y páginas fuera de rango no inventan resultados", async () => {
  const { api } = legacyServer();
  const page = await api.list({ ...defaults, buscar: "100%", pagina: 99, por_pagina: 2 });
  assert.equal(page.paginacion.total, 5);
  assert.equal(page.paginacion.pagina, 3);
  assert.equal(page.notificaciones.length, 1);
  const empty = await api.list({ ...defaults, buscar: "inexistente" });
  assert.equal(empty.paginacion.total, 0);
});

test("el filtro mensual del servidor anterior usa el día argentino al cambiar el mes UTC", async () => {
  const api = createNotificationsApi(async () => response({ notificaciones: [
    { id_notificacion: 1, titulo: "Noviembre", fecha_iso: "2026-12-01T02:59:00", leida: false },
    { id_notificacion: 2, titulo: "Diciembre", fecha_iso: "2026-12-01T03:00:00Z", leida: false },
  ] }), "https://test.invalid");
  const noviembre = await api.list({ ...defaults, mes: "2026-11" });
  const diciembre = await api.list({ ...defaults, mes: "2026-12" });
  assert.deepEqual(noviembre.notificaciones.map((item) => item.id_notificacion), [1]);
  assert.deepEqual(diciembre.notificaciones.map((item) => item.id_notificacion), [2]);
});

test("leer todas funciona con las rutas anteriores sin eliminar el historial", async () => {
  const { api, calls } = legacyServer();
  assert.deepEqual(await api.markAllRead(), { actualizadas: 15 });
  assert.deepEqual((await api.getSummary()).resumen, { total: 23, sin_leer: 0, leidas: 23 });
  assert.equal(calls.filter((call) => call.method === "PUT" && call.path.endsWith("/leida")).length, 15);
  assert.ok(calls.every((call) => !call.path.endsWith("/leidas")));
  assert.deepEqual(await api.markAllRead(), { actualizadas: 0 });
});

test("un fallo parcial al leer avisos se informa y permite reconsultar el estado real", async () => {
  const { api } = legacyServer(3);
  await assert.rejects(api.markAllRead(), /Algunos avisos/);
  const { resumen } = await api.getSummary();
  assert.equal(resumen.total, 23);
  assert.ok(resumen.sin_leer > 0 && resumen.sin_leer < 15);
});

test("errores del resumen no se convierten en un historial vacío", async () => {
  for (const result of [response({ mensaje: "Error del servidor" }, 500), response({}), response({ resumen: { total: 0 } })]) {
    const api = createNotificationsApi(async (url) => url.includes("?")
      ? response({ notificaciones: [], paginacion: { total: 0 } }) : result, "");
    await assert.rejects(api.getSummary());
  }
  const invalidHistory = createNotificationsApi(async (url) => url.endsWith("/resumen") ? response({}, 404) : response({}), "");
  await assert.rejects(invalidHistory.getSummary(), /interpretar/);
  const expiredSession = createNotificationsApi(async () => null, "");
  assert.equal(await expiredSession.getSummary(), null);
});

test("el servidor nuevo conserva la paginación y los conteos del backend", async () => {
  const summary = { resumen: { total: 400, sin_leer: 120, leidas: 280 }, ultima_notificacion: history[1] };
  const page = { notificaciones: history.slice(0, 5), paginacion: { pagina: 3, por_pagina: 5, total: 120, total_paginas: 24 } };
  const calls = [];
  const api = createNotificationsApi(async (url, options) => {
    calls.push({ url, options });
    return response(url.endsWith("/resumen") ? summary : options?.method === "PUT" ? { actualizadas: 120 } : page);
  }, "https://test.invalid");
  const signal = new AbortController().signal;
  assert.equal(await api.getSummary({ signal }), summary);
  assert.equal(await api.list({ ...defaults, pagina: 3, por_pagina: 5, estado: "sin_leer" }, { signal }), page);
  assert.ok(calls[0].url.includes("por_pagina=1"));
  assert.ok(calls[2].url.includes("estado=sin_leer"));
  assert.deepEqual(await api.markAllRead(), { actualizadas: 120 });
  assert.equal(calls.length, 4);
});

const quickRetry = { retryDelays: [0, 0], timeoutMs: 1000 };
const emptySummary = { resumen: { total: 0, sin_leer: 0, leidas: 0 }, ultima_notificacion: null };

test("un corte de red inicial se recupera antes de devolver un error a la interfaz", async () => {
  let calls = 0;
  const api = createNotificationsApi(async () => {
    if (++calls < 3) throw new TypeError("Failed to fetch");
    return response({ notificaciones: [] });
  }, "", quickRetry);
  const pending = api.getSummary();
  assert.equal(api.isReading, true);
  assert.deepEqual(await pending, emptySummary);
  assert.equal(api.isReading, false);
  assert.equal(calls, 3);
});

test("la lista también se recupera de un fallo transitorio sin perder sus filtros", async () => {
  const urls = [];
  const api = createNotificationsApi(async (url) => {
    urls.push(url);
    if (urls.length === 1) throw new TypeError("Failed to fetch");
    return response({ notificaciones: history });
  }, "", quickRetry);
  const page = await api.list({ ...defaults, estado: "leidas" });
  assert.equal(page.paginacion.total, 8);
  assert.equal(urls.length, 2);
  assert.equal(urls[0], urls[1]);
});

test("el fallo persistente tiene reintentos acotados y un mensaje comprensible", async () => {
  let calls = 0;
  const api = createNotificationsApi(async () => { calls++; throw new TypeError("Failed to fetch"); }, "", quickRetry);
  await assert.rejects(api.getSummary(), (error) => /No pudimos conectar/.test(error.message) && !error.message.includes("Failed to fetch"));
  assert.equal(calls, 3);
});

test("salir de la pantalla cancela los reintentos pendientes", async () => {
  let calls = 0, started;
  const firstRequest = new Promise((resolve) => { started = resolve; });
  const controller = new AbortController();
  const api = createNotificationsApi(async () => { calls++; started(); throw new TypeError("Failed to fetch"); }, "", { retryDelays: [500] });
  const pending = api.getSummary({ signal: controller.signal });
  await firstRequest;
  controller.abort();
  await assert.rejects(pending, { name: "AbortError" });
  assert.equal(calls, 1);
});

test("una consulta que no responde vence y se puede recuperar sin quedar cargando", async () => {
  let calls = 0;
  const api = createNotificationsApi(async (url, { signal }) => {
    if (++calls === 2) return response({ notificaciones: [] });
    return new Promise((resolve, reject) => signal.addEventListener("abort", () => reject(new DOMException("Timeout", "AbortError")), { once: true }));
  }, "", { retryDelays: [0], timeoutMs: 10 });
  assert.deepEqual(await api.getSummary(), emptySummary);
  assert.equal(calls, 2);
});

test("se reintentan respuestas temporales del servidor, pero no rechazos de permisos", async () => {
  let calls = 0;
  const unavailable = createNotificationsApi(async () => ++calls === 1 ? response({}, 503) : response({ notificaciones: [] }), "", quickRetry);
  assert.deepEqual(await unavailable.getSummary(), emptySummary);
  assert.equal(calls, 2);
  calls = 0;
  const forbidden = createNotificationsApi(async () => { calls++; return response({ mensaje: "Sin permiso" }, 403); }, "", quickRetry);
  await assert.rejects(forbidden.getSummary(), /Sin permiso/);
  assert.equal(calls, 1);
});

test("eliminar y deshacer usan el servidor y nunca reintentan una escritura automáticamente", async () => {
  const calls = [];
  const api = createNotificationsApi(async (url, options) => {
    calls.push({ url, method: options.method || "GET" });
    return response(options.method ? { mensaje: "Actualizada" } : { notificaciones: [], paginacion: {} });
  }, "https://test.invalid", quickRetry);
  await api.remove(42);
  await api.restore(42);
  assert.deepEqual(calls, [
    { url: "https://test.invalid/api/notificaciones?pagina=1&por_pagina=1", method: "GET" },
    { url: "https://test.invalid/api/notificaciones/42", method: "DELETE" },
    { url: "https://test.invalid/api/notificaciones/42/restaurar", method: "PUT" },
  ]);
  let attempts = 0;
  const failedWrite = createNotificationsApi(async (url, options) => {
    if (!options.method) return response({ notificaciones: [], paginacion: {} });
    attempts++;
    throw new TypeError("Failed to fetch");
  }, "", quickRetry);
  await assert.rejects(failedWrite.remove(42), /No pudimos confirmar si se eliminó/);
  assert.equal(attempts, 1);
});

test("el backend anterior informa que falta actualizar sin llamar rutas cuyo preflight da 404", async () => {
  const calls = [];
  const api = createNotificationsApi(async (url, options) => {
    calls.push({ url, method: options.method || "GET" });
    if (options.method) throw new TypeError("Failed to fetch");
    return response({ notificaciones: history });
  }, "https://test.invalid", quickRetry);
  for (const action of [() => api.remove(42), () => api.restore(42)]) {
    await assert.rejects(action(), /Falta publicar la versión actualizada del backend/);
  }
  assert.deepEqual(calls, [{ url: "https://test.invalid/api/notificaciones?pagina=1&por_pagina=1", method: "GET" }]);
  assert.equal((await api.list(defaults)).paginacion.total, 23);
  assert.ok(calls.every((call) => call.method === "GET"));
});

test("un rechazo del servidor al borrar conserva su explicación y no inventa una falla de conexión", async () => {
  const api = createNotificationsApi(async (url, options) => options.method
    ? response({ mensaje: "Notificación no encontrada." }, 404)
    : response({ notificaciones: [], paginacion: {} }), "", quickRetry);
  await assert.rejects(api.remove(42), { message: "Notificación no encontrada." });
});
