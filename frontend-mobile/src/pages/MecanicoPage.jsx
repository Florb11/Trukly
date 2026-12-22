import MobileFeedback from "../components/MobileFeedback";
import { useCallback, useEffect, useState } from "react";
import { FiCheck, FiCheckCircle, FiClipboard, FiClock, FiTool, FiTruck, FiX } from "react-icons/fi";
import MobileAction, { MobileMetric, MobileRefresh, MobileStatus } from "../components/MobileAction";
import { formatearHorarioReporte } from "../utils/fechaOperativa";
import { apiFetch } from "../utils/api";

const esReporteActivo = (reporte) => ["pendiente", "en revision"].includes(reporte.estado);

export default function MecanicoPage() {
  const [reportes, setReportes] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [filtro, setFiltro] = useState("activos");
  const [seleccionado, setSeleccionado] = useState(null);
  const [nota, setNota] = useState("");
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState("");
  const [mensaje, setMensaje] = useState("");
  const cargar = useCallback(async () => {
    try {
      const resultado = await apiFetch("/api/mecanico/reportes", { signal: AbortSignal.timeout(20000) });
      if (!resultado) return;
      if (!resultado.response.ok) throw new Error(resultado.data.mensaje || "No se pudieron cargar los reportes.");
      setReportes(resultado.data.reportes || []);
      setError("");
    } catch {
      setError("No se pudieron cargar los reportes. Revisá tu conexión y volvé a intentar.");
    } finally { setCargando(false); }
  }, []);
  useEffect(() => {
    const id = setTimeout(cargar, 0);
    return () => clearTimeout(id);
  }, [cargar]);
  const resolver = async (event) => {
    event.preventDefault();
    if (guardando || !seleccionado) return;
    if (!nota.trim()) { setError("Escribí la reparación realizada."); return; }
    setGuardando(true);
    setError("");
    try {
      const resultado = await apiFetch(`/api/mecanico/reportes/${seleccionado.id_reporte}/resolver`, {
        method: "PUT", signal: AbortSignal.timeout(20000),
        body: JSON.stringify({ nota_reparacion: nota.trim() }),
      });
      if (!resultado) return;
      if (!resultado.response.ok) throw new Error(resultado.data.mensaje || "No se pudo resolver el reporte.");
      setReportes((actuales) => actuales.map((reporte) => reporte.id_reporte === seleccionado.id_reporte ? resultado.data.reporte : reporte));
      setSeleccionado(null);
      setMensaje(resultado.data.mensaje || "Reparación finalizada.");
    } catch (err) {
      setError(["TypeError", "TimeoutError", "AbortError"].includes(err.name)
        ? "No se pudo confirmar la reparación. Actualizá los reportes antes de reintentar." : err.message);
    } finally { setGuardando(false); }
  };
  const visibles = reportes.filter((reporte) => filtro === "todos" || (filtro === "activos" ? esReporteActivo(reporte) : reporte.estado === "resuelto"));
  return <section className="page-stack mobile-workspace">
    <header className="page-heading with-action mobile-workspace-heading"><div><span>TALLER</span><h1>Reportes asignados</h1><p>Tu trabajo, organizado en un solo lugar.</p></div><MobileRefresh onClick={cargar} /></header>
    <div className="mobile-metrics"><MobileMetric value={cargando ? "—" : reportes.length} label="Reportes asignados" icon={FiClipboard} /><MobileMetric value={cargando ? "—" : reportes.filter(item => item.estado === "resuelto").length} label="Resueltos" icon={FiCheckCircle} tone="teal" /></div>
    <div className="segmented">{[["activos", "Activos"], ["resueltos", "Resueltos"], ["todos", "Todos"]].map(([valor, texto]) => <button type="button" aria-pressed={filtro === valor} key={valor} className={filtro === valor ? "active" : ""} onClick={() => setFiltro(valor)}>{texto}</button>)}</div>
    {error && !seleccionado && <MobileFeedback variant="error" role="alert">{error}</MobileFeedback>}
    {mensaje && <MobileFeedback variant="success" role="status">{mensaje}</MobileFeedback>}
    {cargando ? <p className="empty" role="status">Cargando reportes...</p> : !visibles.length ? <p className="empty">No hay reportes en esta categoría.</p> : <div className="failure-list">{visibles.map((reporte) => <article key={reporte.id_reporte}>
      <header className="mobile-report-top"><span><FiTool aria-hidden="true" />Reporte #{reporte.id_reporte}</span><MobileStatus state={reporte.estado} /></header>
      <h2>{reporte.descripcion}</h2><p className="mobile-report-unit"><FiTruck aria-hidden="true" />{reporte.camion_nombre || "Camión sin datos"}</p><small className="mobile-report-date"><FiClock aria-hidden="true" />{formatearHorarioReporte(reporte.fecha_hora)}</small>
      {reporte.nota_reparacion && <p className="repair-note">Reparación: {reporte.nota_reparacion}</p>}
      {esReporteActivo(reporte) && <MobileAction tone="success" icon={FiCheck} className="mobile-action-wide" onClick={() => { setSeleccionado(reporte); setNota(""); setError(""); setMensaje(""); }}>Finalizar reparación</MobileAction>}
    </article>)}</div>}
    {seleccionado && <div className="modal-backdrop"><form className="modal-sheet" role="dialog" aria-modal="true" aria-labelledby="repair-title" onSubmit={resolver}>
      <span>REPORTE #{seleccionado.id_reporte}</span><h2 id="repair-title">Finalizar reparación</h2><p>{seleccionado.descripcion}</p>
      {error && <MobileFeedback variant="error" role="alert">{error}</MobileFeedback>}
      <label>Reparación realizada<textarea required maxLength="255" value={nota} onChange={(event) => setNota(event.target.value)} /></label>
      <div><MobileAction tone="neutral" icon={FiX} type="button" disabled={guardando} onClick={() => setSeleccionado(null)}>Cancelar</MobileAction><MobileAction tone="success" icon={FiCheck} type="submit" disabled={guardando}>{guardando ? "Guardando..." : "Confirmar"}</MobileAction></div>
    </form></div>}
  </section>;
}
