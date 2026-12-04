import MobileFeedback from "../components/MobileFeedback";
import { regresoReal } from "../utils/regresoReal";
import { useCallback, useEffect, useRef, useState } from "react";
import { FiCalendar, FiCheck, FiClock, FiFileText, FiMapPin, FiNavigation } from "react-icons/fi";
import { FaQrcode } from "react-icons/fa";
import MobileAction, { MobileStatus } from "../components/MobileAction";
import { formatearHorario } from "../utils/fechaOperativa";
import { Link } from "react-router-dom";
import { apiFetch } from "../utils/api";
import { viajesMasRecientes } from "../utils/ordenChofer";

export default function ViajesPage() {
  const [viajes, setViajes] = useState([]);
  const [estado, setEstado] = useState("activos");
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");
  const [mensaje, setMensaje] = useState("");
  const [aceptando, setAceptando] = useState(null);
  const ocupado = useRef(false);

  const cargarViajes = useCallback(async (signal) => {
    try {
      const result = await apiFetch("/api/choferes/mis-viajes", { signal });
      if (signal?.aborted) return;
      if (!result?.response.ok) throw new Error(result?.data.mensaje || "No se pudieron cargar los viajes");
      setViajes(viajesMasRecientes(Array.isArray(result.data) ? result.data : []));
    } catch (err) {
      if (!signal?.aborted) setError(err.message);
    } finally {
      if (!signal?.aborted) setCargando(false);
    }
  }, []);
  useEffect(() => {
    const controller = new AbortController();
    const id = requestAnimationFrame(() => cargarViajes(controller.signal));
    return () => { cancelAnimationFrame(id); controller.abort(); };
  }, [cargarViajes]);

  const aceptar = async (idViaje) => {
    if (ocupado.current) return;
    ocupado.current = true;
    setAceptando(idViaje); setError(""); setMensaje("");
    try {
      const result = await apiFetch(`/api/choferes/viajes/${idViaje}/aceptar`, { method: "PUT", signal: AbortSignal.timeout(20000) });
      if (!result) return;
      if (!result.response.ok) throw new Error(result.data.mensaje || "No se pudo aceptar el viaje");
      setViajes((actuales) => actuales.map((viaje) => viaje.id_viaje === idViaje ? { ...viaje, ...result.data.viaje } : viaje));
      setMensaje("Viaje aceptado. Escaneá el QR de salida cuando comience el viaje; las horas todavía no empezaron a contar.");
    } catch (err) {
      setError(["AbortError", "TimeoutError", "TypeError"].includes(err.name) ? "No se pudo confirmar la aceptación. Volvé a abrir Mis viajes para comprobar su estado antes de reintentar." : err.message);
    } finally { ocupado.current = false; setAceptando(null); }
  };
  const visibles = viajes.filter((viaje) => estado === "todos" || (estado === "activos" ? ["pendiente", "aceptado", "en curso"].includes(viaje.estado?.toLowerCase()) : viaje.estado?.toLowerCase() === "finalizado"));
  return <section className="page-stack mobile-workspace mobile-trips">
    <header className="page-heading mobile-workspace-heading"><span>MIS ASIGNACIONES</span><h1>Mis viajes</h1><p>Tu ruta, desde la asignación hasta el regreso.</p></header>
    <Link className="mobile-history-link" to="/historial"><FiFileText aria-hidden="true" /><span>Historial de movimientos</span><FiNavigation aria-hidden="true" /></Link>
    <div className="segmented" aria-label="Filtrar viajes"><button type="button" aria-pressed={estado === "activos"} className={estado === "activos" ? "active" : ""} onClick={() => setEstado("activos")}>Activos</button><button type="button" aria-pressed={estado === "finalizados"} className={estado === "finalizados" ? "active" : ""} onClick={() => setEstado("finalizados")}>Finalizados</button><button type="button" aria-pressed={estado === "todos"} className={estado === "todos" ? "active" : ""} onClick={() => setEstado("todos")}>Todos</button></div>
    {error && <MobileFeedback variant="error" role="alert">{error}</MobileFeedback>}{mensaje && <MobileFeedback variant="success" role="status">{mensaje}</MobileFeedback>}
    {cargando ? <p className="empty" role="status">Cargando viajes...</p> : visibles.length === 0 ? <p className="empty">No hay viajes en esta categoría.</p> : <div className="trip-list">{visibles.map((viaje) => <article key={viaje.id_viaje}>
      <header className="mobile-report-top"><span><FiNavigation aria-hidden="true" />Viaje #{viaje.id_viaje}</span><MobileStatus state={viaje.estado} /></header>
      <div className="mobile-trip-route"><div><FiMapPin aria-hidden="true" /><div><small>Origen</small><h2>{viaje.origen}</h2></div></div><div><FiNavigation aria-hidden="true" /><div><small>Destino</small><h2>{viaje.destino}</h2></div></div></div>
      <dl className="mobile-trip-details">
        <div><dt><FiMapPin aria-hidden="true" />Recorrido</dt><dd>{viaje.recorrido || 0} km</dd></div>
        <div><dt><FiCalendar aria-hidden="true" />Salida prevista</dt><dd>{viaje.fecha_salida ? formatearHorario(viaje.fecha_salida) : "Sin fecha"}</dd></div>
        <div><dt><FiClock aria-hidden="true" />Llegada estimada</dt><dd>{viaje.fecha_llegada_estimada || viaje.fecha_llegada ? formatearHorario(viaje.fecha_llegada_estimada || viaje.fecha_llegada) : "Sin estimación"}</dd></div>
        <div><dt><FiCheck aria-hidden="true" />Regreso real (QR)</dt><dd>{regresoReal(viaje)}</dd></div>
      </dl>
      {viaje.estado === "pendiente" && <MobileAction type="button" tone="success" icon={FiCheck} className="mobile-action-wide" disabled={aceptando !== null} aria-busy={aceptando === viaje.id_viaje} onClick={() => aceptar(viaje.id_viaje)}>{aceptando === viaje.id_viaje ? "Aceptando..." : "Aceptar viaje"}</MobileAction>}
      {["aceptado", "en curso"].includes(viaje.estado) && <MobileAction as={Link} className="mobile-action-wide" icon={FaQrcode} to="/escanear">{viaje.estado === "aceptado" ? "Escanear QR de salida" : "Escanear QR de regreso"}</MobileAction>}
    </article>)}</div>}
  </section>;
}
