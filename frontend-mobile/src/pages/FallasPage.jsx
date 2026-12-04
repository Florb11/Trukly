import MobileFeedback from "../components/MobileFeedback";
import { useEffect, useState } from "react";
import { FiClock, FiNavigation, FiPlus, FiSend, FiTool, FiTruck, FiX } from "react-icons/fi";
import MobileAction, { MobileStatus } from "../components/MobileAction";
import { formatearHorario } from "../utils/fechaOperativa";
import { apiFetch } from "../utils/api";
import { reportesMasRecientes } from "../utils/ordenChofer";

export default function FallasPage() {
  const [reportes, setReportes] = useState([]);
  const [viajeActivo, setViajeActivo] = useState(null);
  const [cargando, setCargando] = useState(true);
  const [modal, setModal] = useState(false);
  const [descripcion, setDescripcion] = useState("");
  const [feedback, setFeedback] = useState(null);
  const [guardando, setGuardando] = useState(false);

  const cargar = async () => {
    const [resultadoReportes, resultadoViajes] = await Promise.all([
      apiFetch("/api/choferes/mis-reportes"),
      apiFetch("/api/choferes/mis-viajes"),
    ]);
    if (resultadoReportes?.response.ok) {
      setReportes(reportesMasRecientes(Array.isArray(resultadoReportes.data) ? resultadoReportes.data : []));
    }
    if (resultadoViajes?.response.ok) {
      const viajes = Array.isArray(resultadoViajes.data) ? resultadoViajes.data : [];
      setViajeActivo(viajes.find((viaje) => viaje.estado?.toLowerCase() === "en curso") || null);
    }
    setCargando(false);
  };
  useEffect(() => { const id = requestAnimationFrame(cargar); return () => cancelAnimationFrame(id); }, []);

  const crear = async (event) => {
    event.preventDefault();
    if (!viajeActivo) return;
    setGuardando(true);
    const result = await apiFetch("/api/reportes", {
      method: "POST",
      body: JSON.stringify({
        Camion_id_camion: viajeActivo.Camion_id_camion,
        descripcion: descripcion.trim(),
      }),
    });
    if (result?.response.ok) {
      setFeedback({ type: "ok", text: "Reporte creado correctamente." });
      setModal(false);
      setDescripcion("");
      await cargar();
    } else setFeedback({ type: "error", text: result?.data.mensaje || "No se pudo crear el reporte." });
    setGuardando(false);
  };

  return (
    <section className="page-stack mobile-workspace mobile-failures">
      <header className="page-heading with-action mobile-workspace-heading mobile-failures-heading"><div><span>MANTENIMIENTO</span><h1>Mis reportes de falla</h1><p>Cuidá tu unidad y seguí cada reparación.</p></div><MobileAction type="button" tone="success" icon={FiPlus} onClick={() => setModal(true)} disabled={!viajeActivo || cargando}>Nuevo reporte</MobileAction></header>
      {feedback && !modal && <MobileFeedback variant={feedback.type} role={feedback.type === "error" ? "alert" : "status"}>{feedback.text}</MobileFeedback>}
      {cargando ? <p className="empty compact" role="status">Buscando tu viaje actual...</p> : viajeActivo ? (
        <article className="mobile-assigned-unit">
          <header><span><FiTruck aria-hidden="true" />Tu unidad en viaje</span><MobileStatus state="en curso" /></header>
          <h2>{viajeActivo.camion?.marca || "Camión"} {viajeActivo.camion?.modelo || `#${viajeActivo.Camion_id_camion}`}</h2>
          <p>{viajeActivo.camion?.matricula || `Unidad #${viajeActivo.Camion_id_camion}`}</p>
          <div><FiNavigation aria-hidden="true" /><span>Viaje #{viajeActivo.id_viaje}<small>{viajeActivo.origen} → {viajeActivo.destino}</small></span></div>
        </article>
      ) : <MobileFeedback variant="info">Necesitás tener un viaje en curso para reportar una falla.</MobileFeedback>}
      <header className="mobile-list-heading"><h2>Reportes enviados</h2><span>{cargando ? "—" : reportes.length} reportes</span></header>
      {!cargando && reportes.length === 0 ? <p className="empty">No tenés reportes registrados.</p> : <div className="failure-list">{reportes.map((reporte) => <article key={reporte.id_reporte}>
        <header className="mobile-report-top"><span><FiTool aria-hidden="true" />Reporte #{reporte.id_reporte}</span><MobileStatus state={reporte.estado} /></header><h2>{reporte.descripcion}</h2><p className="mobile-report-unit"><FiTruck aria-hidden="true" />Camión #{reporte.Camion_id_camion}</p><small className="mobile-report-date"><FiClock aria-hidden="true" />{formatearHorario(reporte.fecha_hora)}</small>
      </article>)}</div>}
      {modal && viajeActivo && <div className="modal-backdrop" onMouseDown={() => setModal(false)}><form className="modal-sheet" role="dialog" aria-modal="true" aria-labelledby="new-failure-title" onSubmit={crear} onMouseDown={(event) => event.stopPropagation()}>
        <span>NUEVA FALLA</span><h2 id="new-failure-title">Crear reporte</h2><p>Contanos qué pasó para que el equipo pueda ayudarte.</p>
        {feedback?.type === "error" && <MobileFeedback variant="error" role="alert">{feedback.text}</MobileFeedback>}
        <div className="modal-unit"><FiTruck aria-hidden="true" /><div><small>Unidad asignada</small><strong>{viajeActivo.camion?.marca || "Camión"} {viajeActivo.camion?.modelo || `#${viajeActivo.Camion_id_camion}`}</strong><span>{viajeActivo.camion?.matricula || `Viaje #${viajeActivo.id_viaje}`}</span></div></div>
        <label>Descripción<textarea maxLength="200" value={descripcion} onChange={(event) => setDescripcion(event.target.value)} placeholder="Por ejemplo: escucho un ruido en el motor…" required aria-describedby="failure-description-hint" /></label><p id="failure-description-hint" className="mobile-workspace-note">Describí el problema en hasta 200 caracteres.</p>
        <div><MobileAction type="button" tone="neutral" icon={FiX} onClick={() => setModal(false)}>Cancelar</MobileAction><MobileAction type="submit" tone="success" icon={FiSend} disabled={guardando} aria-busy={guardando}>{guardando ? "Enviando..." : "Enviar reporte"}</MobileAction></div>
      </form></div>}
    </section>
  );
}
