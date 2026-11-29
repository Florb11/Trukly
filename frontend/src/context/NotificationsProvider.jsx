import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { fetchConToken } from "../utils/fetchConToken";
import { NotificationsContext } from "./NotificationsContext";

const DEFAULT_API = import.meta.env.VITE_API_URL || "http://localhost:5000";

export function NotificationsProvider({ children, request = fetchConToken, apiBase = DEFAULT_API }) {
  const [resumen, setResumen] = useState({ total: 0, sin_leer: 0, leidas: 0 });
  const [ultimaNotificacion, setUltimaNotificacion] = useState(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");
  const [revision, setRevision] = useState(0);
  const [ocupados, setOcupados] = useState(new Set());
  const [marcandoTodas, setMarcandoTodas] = useState(false);
  const peticion = useRef(null);
  const acciones = useRef(new Set());
  const todasEnCurso = useRef(false);

  const cargarResumen = useCallback(async () => {
    peticion.current?.abort();
    const controller = new AbortController();
    peticion.current = controller;
    try {
      const resultado = await request(`${apiBase}/api/notificaciones/resumen`, { signal: controller.signal });
      if (!resultado || controller.signal.aborted) return;
      if (!resultado.respuesta.ok) throw new Error(resultado.data.mensaje || "No se pudieron consultar tus notificaciones.");
      setResumen(resultado.data.resumen);
      setUltimaNotificacion(resultado.data.ultima_notificacion || null);
      setError("");
    } catch (fallo) {
      if (!controller.signal.aborted) setError(fallo.message);
    } finally {
      if (!controller.signal.aborted) setCargando(false);
    }
  }, [request, apiBase]);

  const actualizar = useCallback(() => {
    setRevision((valor) => valor + 1);
    return cargarResumen();
  }, [cargarResumen]);

  useEffect(() => {
    const inicio = window.setTimeout(cargarResumen, 0);
    const refrescarVisible = () => { if (!document.hidden) actualizar(); };
    const intervalo = window.setInterval(refrescarVisible, 30000);
    window.addEventListener("focus", refrescarVisible);
    window.addEventListener("notificacionesActualizadas", actualizar);
    return () => {
      window.clearTimeout(inicio);
      window.clearInterval(intervalo);
      window.removeEventListener("focus", refrescarVisible);
      window.removeEventListener("notificacionesActualizadas", actualizar);
      peticion.current?.abort();
    };
  }, [actualizar, cargarResumen]);

  const marcarComoLeida = useCallback(async (id) => {
    if (todasEnCurso.current || acciones.current.has(id)) return null;
    acciones.current.add(id);
    setOcupados(new Set(acciones.current));
    try {
      const resultado = await request(`${apiBase}/api/notificaciones/${id}/leida`, { method: "PUT" });
      if (!resultado) return null;
      if (!resultado.respuesta.ok) throw new Error(resultado.data.mensaje || "No se pudo marcar el aviso como leído.");
      window.dispatchEvent(new Event("notificacionesActualizadas"));
      return resultado.data;
    } finally {
      acciones.current.delete(id);
      setOcupados(new Set(acciones.current));
    }
  }, [request, apiBase]);

  const marcarTodasComoLeidas = useCallback(async () => {
    if (todasEnCurso.current || acciones.current.size) return null;
    todasEnCurso.current = true;
    setMarcandoTodas(true);
    try {
      const resultado = await request(`${apiBase}/api/notificaciones/leidas`, { method: "PUT" });
      if (!resultado) return null;
      if (!resultado.respuesta.ok) throw new Error(resultado.data.mensaje || "No se pudieron marcar tus avisos como leídos.");
      window.dispatchEvent(new Event("notificacionesActualizadas"));
      return resultado.data;
    } finally {
      todasEnCurso.current = false;
      setMarcandoTodas(false);
    }
  }, [request, apiBase]);

  const value = useMemo(() => ({
    resumen, ultimaNotificacion, cargando, error, revision, ocupados, marcandoTodas,
    actualizar, marcarComoLeida, marcarTodasComoLeidas, request, apiBase,
  }), [resumen, ultimaNotificacion, cargando, error, revision, ocupados, marcandoTodas,
    actualizar, marcarComoLeida, marcarTodasComoLeidas, request, apiBase]);

  return <NotificationsContext.Provider value={value}>{children}</NotificationsContext.Provider>;
}

