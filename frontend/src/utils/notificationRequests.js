const transientStatuses = new Set([408, 429, 502, 503, 504]);
const aborted = () => new DOMException("Consulta cancelada", "AbortError");

function pause(ms, signal) {
  if (signal?.aborted) return Promise.reject(aborted());
  return new Promise((resolve, reject) => {
    const cancel = () => { clearTimeout(timer); reject(aborted()); };
    const timer = setTimeout(() => { signal?.removeEventListener("abort", cancel); resolve(); }, ms);
    signal?.addEventListener("abort", cancel, { once: true });
  });
}

async function attempt(request, url, options, timeoutMs) {
  const controller = new AbortController();
  const signal = options?.signal;
  if (signal?.aborted) throw aborted();
  const cancel = () => controller.abort();
  signal?.addEventListener("abort", cancel, { once: true });
  let timedOut = false;
  const timer = setTimeout(() => { timedOut = true; controller.abort(); }, timeoutMs);
  try {
    const result = await request(url, { ...options, signal: controller.signal });
    if (signal?.aborted) throw aborted();
    if (timedOut) throw new DOMException("La consulta tardó demasiado", "TimeoutError");
    return result;
  } catch (error) {
    if (signal?.aborted) throw aborted();
    if (timedOut) throw new DOMException("La consulta tardó demasiado", "TimeoutError");
    throw error;
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener("abort", cancel);
  }
}

export function notificationError(error) {
  if (["TypeError", "TimeoutError"].includes(error?.name)) {
    return new Error("No pudimos conectar con tus notificaciones. Revisá tu conexión y volvé a intentarlo.");
  }
  return error;
}

// Solo las lecturas se reintentan: nunca repetir una modificación automáticamente.
export async function readNotifications(request, url, options, { retryDelays = [600, 1500], timeoutMs = 12000 } = {}) {
  for (let index = 0; index <= retryDelays.length; index++) {
    try {
      const result = await attempt(request, url, options, timeoutMs);
      if (!result || !transientStatuses.has(result.respuesta.status) || index === retryDelays.length) return result;
    } catch (error) {
      if (options?.signal?.aborted) throw aborted();
      if (error.name === "AbortError") throw error;
      if (!["TypeError", "TimeoutError"].includes(error.name) || index === retryDelays.length) throw notificationError(error);
    }
    await pause(retryDelays[index], options?.signal);
  }
}
