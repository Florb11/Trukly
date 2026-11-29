import { useEffect, useState } from "react";
import { useNotifications } from "../context/NotificationsContext";

export default function useNotificationsList(parametros, enabled = true) {
  const { api, revision } = useNotifications();
  const query = new URLSearchParams(parametros).toString();
  const [datos, setDatos] = useState(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");
  const [loadedKey, setLoadedKey] = useState("");
  const key = `${revision}:${query}`;

  useEffect(() => {
    if (!enabled) return;
    const controller = new AbortController();
    const inicio = window.setTimeout(async () => {
      setCargando(true);
      setError("");
      try {
        const data = await api.list(Object.fromEntries(new URLSearchParams(query)), { signal: controller.signal });
        if (!data || controller.signal.aborted) return;
        setDatos(data);
      } catch (fallo) {
        if (!controller.signal.aborted) setError(fallo.message);
      } finally {
        if (!controller.signal.aborted) {
          setCargando(false);
          setLoadedKey(key);
        }
      }
    }, 200);
    return () => { window.clearTimeout(inicio); controller.abort(); };
  }, [api, query, key, enabled]);

  return {
    datos,
    cargando: enabled && (cargando || loadedKey !== key),
    error: enabled && !cargando && loadedKey === key ? error : "",
  };
}
