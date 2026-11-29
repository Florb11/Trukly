import { notificationDate } from "./notifications.js";

function checkResult(result, message) {
  if (!result) return null;
  if (!result.respuesta.ok) throw new Error(result.data?.mensaje || result.data?.msg || message);
  return result.data;
}

function readHistory(data) {
  if (!Array.isArray(data?.notificaciones)) throw new Error("No se pudieron interpretar tus notificaciones.");
  return data.notificaciones.map((item) => ({
    ...item,
    fecha_iso: item.fecha_iso || item.fecha_hora?.replace(" ", "T") || null,
  })).sort((a, b) => (notificationDate(b)?.getTime() || 0) - (notificationDate(a)?.getTime() || 0)
    || Number(b.id_notificacion) - Number(a.id_notificacion));
}

function historySummary(items) {
  const unread = items.filter((item) => !item.leida);
  return {
    resumen: { total: items.length, sin_leer: unread.length, leidas: items.length - unread.length },
    ultima_notificacion: unread[0] || items[0] || null,
  };
}

function historyPage(items, params) {
  const search = (params.buscar || "").trim().toLocaleLowerCase("es-AR");
  let filtered = items.filter((item) => {
    const date = notificationDate(item);
    const month = date ? `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}` : "";
    return (params.estado !== "sin_leer" || !item.leida)
      && (params.estado !== "leidas" || item.leida)
      && (!search || `${item.titulo || ""} ${item.mensaje || ""}`.toLocaleLowerCase("es-AR").includes(search))
      && (!params.mes || params.mes === month);
  });
  if (params.orden === "antiguas") filtered = [...filtered].reverse();
  const size = Math.min(50, Math.max(1, Number(params.por_pagina) || 10));
  const pages = Math.max(1, Math.ceil(filtered.length / size));
  const page = Math.min(pages, Math.max(1, Number(params.pagina) || 1));
  return {
    notificaciones: filtered.slice((page - 1) * size, page * size),
    paginacion: { pagina: page, por_pagina: size, total: filtered.length, total_paginas: pages },
  };
}

// Mantiene operativo el centro si el frontend se publica antes que el backend.
export function createNotificationsApi(request, apiBase) {
  const base = `${apiBase}/api/notificaciones`;
  let legacy = false;
  const getHistory = async (options) => {
    const data = checkResult(await request(base, options), "No se pudieron cargar tus notificaciones.");
    return data ? readHistory(data) : null;
  };

  return {
    async getSummary(options) {
      if (!legacy) {
        const result = await request(`${base}/resumen`, options);
        if (!result) return null;
        if (result.respuesta.status !== 404) {
          const data = checkResult(result, "No se pudieron consultar los contadores de notificaciones.");
          const summary = data?.resumen;
          if (!summary || ![summary.total, summary.sin_leer, summary.leidas].every(Number.isInteger)) {
            throw new Error("No se pudieron consultar los contadores de notificaciones.");
          }
          return data;
        }
        legacy = true;
      }
      const items = await getHistory(options);
      return items ? historySummary(items) : null;
    },

    async list(params, options) {
      if (legacy) {
        const items = await getHistory(options);
        return items ? historyPage(items, params) : null;
      }
      const data = checkResult(await request(`${base}?${new URLSearchParams(params)}`, options), "No se pudieron cargar tus notificaciones.");
      if (!data) return null;
      if (data.paginacion) return data;
      legacy = true;
      return historyPage(readHistory(data), params);
    },

    async markAllRead() {
      if (!legacy) {
        const result = await request(`${base}/leidas`, { method: "PUT" });
        if (!result || result.respuesta.status !== 404) return checkResult(result, "No se pudieron marcar tus avisos como leídos.");
        legacy = true;
      }
      const items = await getHistory();
      if (!items) return null;
      const unread = items.filter((item) => !item.leida);
      for (let index = 0; index < unread.length; index += 4) {
        const results = await Promise.allSettled(unread.slice(index, index + 4).map(async (item) =>
          checkResult(await request(`${base}/${item.id_notificacion}/leida`, { method: "PUT" }), "No se pudo marcar un aviso como leído.")));
        if (results.some((result) => result.status === "rejected")) {
          throw new Error("Algunos avisos no se pudieron marcar como leídos. Actualizamos el historial; podés volver a intentarlo.");
        }
        if (results.some((result) => result.value === null)) return null;
      }
      return { actualizadas: unread.length };
    },
  };
}
