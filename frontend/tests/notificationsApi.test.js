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

test("servidor publicado anterior: resumen 404 no deja contadores en cero", async () => {
  const { api } = legacyServer();
  const [summary, page] = await Promise.all([api.getSummary(), api.list(defaults)]);
  assert.deepEqual(summary.resumen, { total: 23, sin_leer: 15, leidas: 8 });
  assert.equal(page.notificaciones.length, 10);
  assert.equal(page.paginacion.total, 23);
  assert.equal(summary.ultima_notificacion.id_notificacion, 2);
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

test("leer todas funciona con las rutas anteriores sin eliminar el historial", async () => {
  const { api, calls } = legacyServer();
  assert.deepEqual(await api.markAllRead(), { actualizadas: 15 });
  assert.deepEqual((await api.getSummary()).resumen, { total: 23, sin_leer: 0, leidas: 23 });
  assert.equal(calls.filter((call) => call.method === "PUT" && call.path.endsWith("/leida")).length, 15);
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
    const api = createNotificationsApi(async () => result, "");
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
  assert.ok(calls[1].url.includes("estado=sin_leer"));
  assert.equal(calls[1].options.signal, signal);
  assert.deepEqual(await api.markAllRead(), { actualizadas: 120 });
  assert.equal(calls.length, 3);
});
