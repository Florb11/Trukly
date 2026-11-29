import MobileFeedback from "../components/MobileFeedback";
import { useState } from "react";
import { FiBell, FiCheck, FiCheckCircle, FiChevronLeft, FiChevronRight, FiClock, FiInbox, FiRefreshCw } from "react-icons/fi";
import MobileAction from "../components/MobileAction";
import { formatearHorario } from "../utils/fechaOperativa";
import { useOutletContext } from "react-router-dom";
import { apiFetch } from "../utils/api";
import { paginarAvisos } from "../utils/paginarAvisos";
import PushSettings from "../components/PushSettings";

export default function NotificacionesPage() {
  const { notificaciones, setNotificaciones, cargando, error, cargar } = useOutletContext();
  const [filtro, setFiltro] = useState("todas");
  const [pagina, setPagina] = useState(1);
  const [guardando, setGuardando] = useState(null);
  const [errorGuardar, setErrorGuardar] = useState("");
  const visibles = notificaciones.filter((aviso) => filtro === "todas" || !aviso.leida);

  const marcarLeida = async (id) => {
    if (guardando !== null) return;
    setGuardando(id);
    setErrorGuardar("");
    try {
      const resultado = await apiFetch(`/api/notificaciones/${id}/leida`, {
        method: "PUT", signal: AbortSignal.timeout(20000),
      });
      if (!resultado) return;
      if (!resultado.response.ok) throw new Error(resultado.data.mensaje || "No se pudo marcar el aviso como leído.");
      setNotificaciones((actuales) => actuales.map((aviso) => aviso.id_notificacion === id
        ? { ...aviso, leida: true } : aviso));
      await cargar();
    } catch (err) {
      setErrorGuardar(err.name === "TypeError" || err.name === "TimeoutError"
        ? "No se pudo confirmar la lectura. Actualizá los avisos y volvé a intentar." : err.message);
    } finally {
      setGuardando(null);
    }
  };

  const sinLeer = notificaciones.filter(aviso => !aviso.leida).length;
  const { totalPaginas, paginaActual, avisosPagina } = paginarAvisos(visibles, pagina);
  return (
    <section className="page-stack mobile-workspace mobile-notifications">
      <header className="page-heading with-action mobile-workspace-heading">
        <div><span>TU CENTRO DE AVISOS</span><h1>Notificaciones</h1><p>{cargando ? "Buscando novedades de tu operación…" : sinLeer ? `${sinLeer} ${sinLeer === 1 ? "aviso sin leer" : "avisos sin leer"}` : "Estás al día con tu operación."}</p></div>
        <button type="button" className="mobile-workspace-refresh" onClick={cargar} title="Actualizar avisos" aria-label="Actualizar avisos"><FiRefreshCw aria-hidden="true" /></button>
      </header>
      <div className="segmented notification-filters" aria-label="Filtrar notificaciones">
        <button type="button" aria-pressed={filtro === "todas"} className={filtro === "todas" ? "active" : ""} onClick={() => { setFiltro("todas"); setPagina(1); }}>Todas <span>{cargando ? "—" : notificaciones.length}</span></button>
        <button type="button" aria-pressed={filtro === "pendientes"} className={filtro === "pendientes" ? "active" : ""} onClick={() => { setFiltro("pendientes"); setPagina(1); }}>Sin leer <span>{cargando ? "—" : sinLeer}</span></button>
      </div>
      {(errorGuardar || error) && <MobileFeedback variant="error" role="alert">{errorGuardar || error}</MobileFeedback>}
      {cargando ? <p className="empty" role="status">Cargando avisos...</p> : visibles.length === 0 ? (
        <div className="mobile-notifications-empty"><span><FiInbox aria-hidden="true" /></span><h2>{error ? "No pudimos cargar tus avisos" : filtro === "todas" ? "Todavía no hay novedades" : "Todo leído"}</h2><p>{error ? "Actualizá para volver a intentarlo." : filtro === "todas" ? "Las novedades de tu equipo aparecerán acá." : "No tenés avisos pendientes de lectura."}</p></div>
      ) : <ul className="mobile-notification-list" aria-label="Avisos de tu operación">{avisosPagina.map((aviso) => (
        <li key={aviso.id_notificacion} className={aviso.leida ? "read" : "unread"}>
          <div className="mobile-notification-icon"><FiBell aria-hidden="true" /></div>
          <article>
            <header><h2>{aviso.titulo}</h2>{!aviso.leida && <span className="mobile-notification-dot" aria-label="Sin leer" />}</header>
            <p>{aviso.mensaje}</p>
            <div className="mobile-notification-meta"><time><FiClock aria-hidden="true" />{formatearHorario(aviso.fecha_hora)}</time>{aviso.leida ? <span><FiCheckCircle aria-hidden="true" />Leída</span> : <span className="mobile-notification-new">Nueva</span>}</div>
            {!aviso.leida && <MobileAction type="button" tone="primary" icon={FiCheck} disabled={guardando !== null} aria-busy={guardando === aviso.id_notificacion} onClick={() => marcarLeida(aviso.id_notificacion)}>{guardando === aviso.id_notificacion ? "Guardando..." : "Marcar como leída"}</MobileAction>}
          </article>
        </li>
      ))}</ul>}
      {totalPaginas > 1 && <nav className="mobile-notifications-pagination" aria-label="Páginas de notificaciones"><button type="button" className="mobile-workspace-refresh" disabled={paginaActual <= 1} aria-label="Página anterior" onClick={() => setPagina(paginaActual - 1)}><FiChevronLeft aria-hidden="true" /></button><span role="status">Página {paginaActual} de {totalPaginas}</span><button type="button" className="mobile-workspace-refresh" disabled={paginaActual >= totalPaginas} aria-label="Página siguiente" onClick={() => setPagina(paginaActual + 1)}><FiChevronRight aria-hidden="true" /></button></nav>}
      <PushSettings />
    </section>
  );
}
