import MobileFeedback from "../components/MobileFeedback";
import { useCallback, useEffect, useState } from "react";
import { FiCheck, FiCheckCircle, FiClock, FiSettings, FiTool, FiTruck, FiUser, FiX } from "react-icons/fi";
import MobileAction, { MobileMetric, MobileRefresh, MobileStatus } from "../components/MobileAction";
import { formatearHorarioReporte } from "../utils/fechaOperativa";
import { apiFetch } from "../utils/api";

export default function OperadorPage() {
  const [reportes, setReportes] = useState([]);
  const [mecanicos, setMecanicos] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [errorMecanicos, setErrorMecanicos] = useState("");
  const [filtro, setFiltro] = useState("activos");
  const [reporte, setReporte] = useState(null);
  const [accion, setAccion] = useState("estado");
  const [estado, setEstado] = useState("");
  const [mecanico, setMecanico] = useState("");
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState("");
  const [mensaje, setMensaje] = useState("");
  const cargar = useCallback(async () => {
    try {
      const resultado = await apiFetch("/api/reportes", { signal: AbortSignal.timeout(20000) });
      if (!resultado) return;
      if (!resultado.response.ok) throw new Error(resultado.data.mensaje || "No se pudieron cargar los reportes.");
      setReportes(resultado.data.reportes || []);
      setError("");
    } catch { setError("No se pudieron cargar los reportes. Revisá tu conexión y volvé a intentar."); }
    finally { setCargando(false); }
  }, []);
  useEffect(() => {
    const id = setTimeout(cargar, 0);
    return () => clearTimeout(id);
  }, [cargar]);
  const abrir = async (item) => {
    setReporte(item);
    setEstado(item.estado);
    setMecanico("");
    setAccion("estado");
    setError("");
    setMensaje("");
    setMecanicos([]);
    setErrorMecanicos("");
    try {
      const resultado = await apiFetch("/api/operador/mecanicos", { signal: AbortSignal.timeout(20000) });
      if (!resultado) return;
      if (!resultado.response.ok) throw new Error();
      setMecanicos(Array.isArray(resultado.data) ? resultado.data : []);
    } catch { setErrorMecanicos("No se pudieron cargar los mecánicos. Cerrá y volvé a abrir el reporte para reintentar."); }
  };
  const guardar = async (event) => {
    event.preventDefault();
    if (guardando || !reporte) return;
    setGuardando(true);
    setError("");
    try {
      const resultado = await apiFetch(`/api/reportes/${reporte.id_reporte}/${accion === "estado" ? "estado" : "asignar-mecanico"}`, {
        method: "PUT", signal: AbortSignal.timeout(20000),
        body: JSON.stringify(accion === "estado" ? { estado } : { Mecanico_Usuario_idUsuario: Number(mecanico) }),
      });
      if (!resultado) return;
      if (!resultado.response.ok) throw new Error(resultado.data.mensaje || "No se pudo actualizar el reporte.");
      setReportes((actuales) => actuales.map((item) => item.id_reporte === reporte.id_reporte ? resultado.data.reporte : item));
      setReporte(null);
      setMensaje(resultado.data.mensaje || "Reporte actualizado.");
    } catch (err) {
      setError(["TypeError", "TimeoutError", "AbortError"].includes(err.name)
        ? "No se pudo confirmar el cambio. Actualizá los reportes antes de reintentar." : err.message);
    } finally { setGuardando(false); }
  };
  const activos = (item) => ["pendiente", "en revision"].includes(item.estado);
  const visibles = reportes.filter((item) => filtro === "todos" || (filtro === "activos" ? activos(item) : !activos(item)));
  return <section className="page-stack mobile-workspace">
    <header className="page-heading with-action mobile-workspace-heading"><div><span>OPERACIÓN</span><h1>Reportes de falla</h1><p>Coordiná cada novedad de tu flota.</p></div><MobileRefresh onClick={cargar} /></header>
    <div className="mobile-metrics"><MobileMetric value={cargando ? "—" : reportes.filter(activos).length} label="Reportes activos" icon={FiTool} tone="amber" /><MobileMetric value={cargando ? "—" : reportes.filter(item => !activos(item)).length} label="Cerrados" icon={FiCheckCircle} tone="teal" /></div>
    <div className="segmented">{[["activos", "Activos"], ["cerrados", "Cerrados"], ["todos", "Todos"]].map(([valor, texto]) => <button type="button" aria-pressed={filtro === valor} key={valor} className={filtro === valor ? "active" : ""} onClick={() => setFiltro(valor)}>{texto}</button>)}</div>
    {error && !reporte && <MobileFeedback variant="error" role="alert">{error}</MobileFeedback>}
    {mensaje && <MobileFeedback variant="success" role="status">{mensaje}</MobileFeedback>}
    {cargando ? <p className="empty" role="status">Cargando reportes...</p> : !visibles.length ? <p className="empty">No hay reportes en esta categoría.</p> : <div className="failure-list">{visibles.map((item) => <article key={item.id_reporte}>
      <header className="mobile-report-top"><span><FiTool aria-hidden="true" />Reporte #{item.id_reporte}</span><MobileStatus state={item.estado} /></header><h2>{item.descripcion}</h2>
      <p className="mobile-report-unit"><FiTruck aria-hidden="true" />{item.camion_nombre || "Camión sin datos"}</p><p className="mobile-report-unit"><FiUser aria-hidden="true" />{item.Mecanico_Usuario_idUsuario ? item.mecanico_nombre || "Mecánico sin datos" : "Sin mecánico asignado"}</p><small className="mobile-report-date"><FiClock aria-hidden="true" />{formatearHorarioReporte(item.fecha_hora)}</small>
      {item.nota_reparacion && <p className="repair-note">Reparación: {item.nota_reparacion}</p>}
      <MobileAction icon={FiSettings} className="mobile-action-wide" disabled={!activos(item)} onClick={() => abrir(item)}>Gestionar reporte</MobileAction>
    </article>)}</div>}
    {reporte && <div className="modal-backdrop"><form className="modal-sheet" role="dialog" aria-modal="true" aria-labelledby="manage-title" onSubmit={guardar}>
      <span>REPORTE #{reporte.id_reporte}</span><h2 id="manage-title">Gestionar reporte</h2><p>{reporte.descripcion}</p>
      <div className="segmented notification-filters"><button type="button" disabled={guardando} className={accion === "estado" ? "active" : ""} onClick={() => { setAccion("estado"); setError(""); }}>Estado</button><button type="button" disabled={guardando} className={accion === "mecanico" ? "active" : ""} onClick={() => { setAccion("mecanico"); setError(""); }}>Mecánico</button></div>
      {error && <MobileFeedback variant="error" role="alert">{error}</MobileFeedback>}
      {accion === "estado" ? <label>Nuevo estado<select required value={estado} onChange={(event) => setEstado(event.target.value)}>
        {!reporte.Mecanico_Usuario_idUsuario && <option value="pendiente">Pendiente</option>}<option value="en revision">En revisión</option><option value="cancelado">Cancelado</option>
        {!["pendiente", "en revision", "cancelado"].includes(reporte.estado) && <option value={reporte.estado} disabled>{reporte.estado}</option>}
      </select></label> : <><label>Mecánico<select required value={mecanico} onChange={(event) => setMecanico(event.target.value)}><option value="">Seleccionar</option>{mecanicos.map((item) => <option key={item.id_usuario} value={item.id_usuario}>{item.nombre} {item.apellido} ({item.especialidad})</option>)}</select></label>{errorMecanicos && <MobileFeedback variant="error" role="alert">{errorMecanicos}</MobileFeedback>}{!errorMecanicos && !mecanicos.length && <MobileFeedback variant="info">No hay mecánicos disponibles.</MobileFeedback>}</>}
      <div><MobileAction type="button" tone="neutral" icon={FiX} disabled={guardando} onClick={() => setReporte(null)}>Cancelar</MobileAction><MobileAction type="submit" tone={accion === "estado" && estado === "cancelado" ? "danger" : "success"} icon={FiCheck} disabled={guardando || (accion === "estado" ? estado === reporte.estado : !mecanico)}>{guardando ? "Guardando..." : "Confirmar"}</MobileAction></div>
    </form></div>}
  </section>;
}
