import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { fetchConToken } from "../utils/fetchConToken";
import { NotificationsContext } from "./NotificationsContext";
import { createNotificationsApi } from "../utils/notificationsApi";

const DEFAULT_API = import.meta.env.VITE_API_URL || "http://localhost:5000";

export function NotificationsProvider({ children, request = fetchConToken, apiBase = DEFAULT_API }) {
  const [resumen, setResumen] = useState({ total: null, sin_leer: null, leidas: null });
  const api = useMemo(() => createNotificationsApi(request, apiBase), [request, apiBase]);
  const [ultimaNotificacion, setUltimaNotificacion] = useState(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");
  const [revision, setRevision] = useState(0);
  const [ocupados, setOcupados] = useState(new Set());
  const [marcandoTodas, setMarcandoTodas] = useState(false);
  const [ultimaEliminada, setUltimaEliminada] = useState(null);
  const peticion = useRef(null);
  const acciones = useRef(new Set());
  const todasEnCurso = useRef(false);

  const cargarResumen = useCallback(async () => {
    peticion.current?.abort();
    const controller = new AbortController();
    peticion.current = controller;
    setCargando(true);
    setError("");
    try {
      const data = await api.getSummary({ signal: controller.signal });
      if (!data || controller.signal.aborted) return;
      setResumen(data.resumen);
      setUltimaNotificacion(data.ultima_notificacion || null);
      setError("");
    } catch (fallo) {
      if (!controller.signal.aborted) setError(fallo.message);
    } finally {
      if (!controller.signal.aborted) setCargando(false);
    }
  }, [api]);

  const actualizar = useCallback(() => {
    setRevision((valor) => valor + 1);
    return cargarResumen();
  }, [cargarResumen]);

  useEffect(() => {
    const inicio = window.setTimeout(cargarResumen, 0);
    const refrescarVisible = () => { if (!document.hidden && !api.isReading) actualizar(); };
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
  }, [actualizar, cargarResumen, api]);

  const ejecutarAccion = useCallback(async (id, accion) => {
    if (todasEnCurso.current || acciones.current.has(id)) return null;
    acciones.current.add(id);
    setOcupados(new Set(acciones.current));
    try {
      return await accion();
    } finally {
      window.dispatchEvent(new Event("notificacionesActualizadas"));
      acciones.current.delete(id);
      setOcupados(new Set(acciones.current));
    }
  }, []);

  const marcarComoLeida = useCallback((id) => ejecutarAccion(id, () => api.markRead(id)), [api, ejecutarAccion]);

  const eliminarNotificacion = useCallback(async (item) => {
    const data = await ejecutarAccion(item.id_notificacion, () => api.remove(item.id_notificacion));
    if (data) {
      if (data.resumen) setResumen(data.resumen);
      setUltimaEliminada({ id: item.id_notificacion, titulo: item.titulo });
    }
    return data;
  }, [api, ejecutarAccion]);

  const restaurarNotificacion = useCallback(async () => {
    if (!ultimaEliminada) return null;
    const id = ultimaEliminada.id;
    const data = await ejecutarAccion(id, () => api.restore(id));
    if (data) {
      if (data.resumen) setResumen(data.resumen);
      setUltimaEliminada((actual) => actual?.id === id ? null : actual);
    }
    return data;
  }, [api, ejecutarAccion, ultimaEliminada]);

  const cerrarAvisoEliminacion = useCallback(() => setUltimaEliminada(null), []);

  const marcarTodasComoLeidas = useCallback(async () => {
    if (todasEnCurso.current || acciones.current.size) return null;
    todasEnCurso.current = true;
    setMarcandoTodas(true);
    try {
      return await api.markAllRead();
    } finally {
      window.dispatchEvent(new Event("notificacionesActualizadas"));
      todasEnCurso.current = false;
      setMarcandoTodas(false);
    }
  }, [api]);

  const value = useMemo(() => ({
    resumen, ultimaNotificacion, cargando, error, revision, ocupados, marcandoTodas,
    actualizar, marcarComoLeida, marcarTodasComoLeidas, api,
    ultimaEliminada, eliminarNotificacion, restaurarNotificacion, cerrarAvisoEliminacion,
  }), [resumen, ultimaNotificacion, cargando, error, revision, ocupados, marcandoTodas,
    actualizar, marcarComoLeida, marcarTodasComoLeidas, api,
    ultimaEliminada, eliminarNotificacion, restaurarNotificacion, cerrarAvisoEliminacion]);

  return <NotificationsContext.Provider value={value}>{children}</NotificationsContext.Provider>;
}

