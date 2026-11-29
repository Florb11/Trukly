import DashboardAction from "../DashboardAction";
import { useCallback, useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Link, useLocation } from "react-router-dom";
import { FiBell, FiCheckCircle, FiCheckSquare, FiX } from "react-icons/fi";
import { useNotifications } from "../../context/NotificationsContext";
import useNotificationsList from "../../hooks/useNotificationsList";
import { notificationsPath } from "../../utils/notifications";
import NotificationRow from "./NotificationRow";
import NotificationUndo from "./NotificationUndo";
import NotificationLoading from "./NotificationLoading";
import FormMessage from "../FormMessage";
import "./NotificationCenter.css";

function NotificationCenter({ theme = "light" }) {
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);
  const [estado, setEstado] = useState("todas");
  const [feedback, setFeedback] = useState({ error: false, text: "" });
  const [position, setPosition] = useState({});
  const triggerRef = useRef(null);
  const panelRef = useRef(null);
  const closeRef = useRef(null);
  const filterRef = useRef(null);
  const panelId = useId();
  const { resumen, error: summaryError, ocupados, marcandoTodas, marcarComoLeida, marcarTodasComoLeidas, eliminarNotificacion, ultimaEliminada, actualizar } = useNotifications();
  const { datos, cargando, error } = useNotificationsList({ pagina: 1, por_pagina: 5, estado }, open);

  const posicionar = useCallback(() => {
    const rect = triggerRef.current?.getBoundingClientRect();
    if (!rect) return;
    const width = Math.min(424, window.innerWidth - 32);
    const top = rect.bottom + 12;
    setPosition({ width, top, left: Math.max(16, Math.min(rect.right - width, window.innerWidth - width - 16)), maxHeight: window.innerHeight - top - 16 });
  }, []);

  useEffect(() => {
    if (!open) return;
    const focus = window.requestAnimationFrame(() => closeRef.current?.focus());
    const cerrarFuera = (event) => {
      if (!panelRef.current?.contains(event.target) && !triggerRef.current?.contains(event.target)) setOpen(false);
    };
    const tecla = (event) => {
      if (event.key === "Escape") { setOpen(false); triggerRef.current?.focus(); }
    };
    document.addEventListener("pointerdown", cerrarFuera);
    document.addEventListener("keydown", tecla);
    window.addEventListener("resize", posicionar);
    window.addEventListener("scroll", posicionar, true);
    return () => {
      window.cancelAnimationFrame(focus);
      document.removeEventListener("pointerdown", cerrarFuera);
      document.removeEventListener("keydown", tecla);
      window.removeEventListener("resize", posicionar);
      window.removeEventListener("scroll", posicionar, true);
    };
  }, [open, posicionar]);

  const leer = async (item) => {
    try {
      if (!await marcarComoLeida(item.id_notificacion)) return;
      setFeedback({ error: false, text: "Notificación marcada como leída." });
      filterRef.current?.focus();
    } catch (fallo) { setFeedback({ error: true, text: fallo.message }); }
  };
  const leerTodas = async () => {
    try {
      if (!await marcarTodasComoLeidas()) return;
      setFeedback({ error: false, text: "Tus notificaciones están al día." });
      filterRef.current?.focus();
    } catch (fallo) { setFeedback({ error: true, text: fallo.message }); }
  };
  const eliminar = async (item) => {
    setFeedback({ error: false, text: "" });
    try {
      if (await eliminarNotificacion(item)) filterRef.current?.focus();
    } catch (failure) { setFeedback({ error: true, text: failure.message }); }
  };

  return (
    <div className="nc-topbar-control">
      <button type="button" className={`nc-bell${open ? " nc-bell--open" : ""}`} ref={triggerRef}
        aria-label={resumen.sin_leer === null ? "Notificaciones, conteo no disponible" : `Notificaciones, ${resumen.sin_leer} sin leer`} aria-expanded={open} aria-haspopup="dialog" aria-controls={open ? panelId : undefined}
        onClick={() => { if (!open) { posicionar(); setFeedback({ error: false, text: "" }); } setOpen(!open); }}>
        <FiBell aria-hidden="true" />
        {resumen.sin_leer > 0 && <span className="nc-unread-badge" aria-hidden="true">{resumen.sin_leer > 99 ? "99+" : resumen.sin_leer}</span>}
      </button>
      {open && createPortal(
        <section className="nc-theme nc-popover" data-theme={theme} ref={panelRef} id={panelId} style={position} role="dialog" aria-label="Centro de notificaciones">
          <div className="nc-popover__heading">
            <div className="nc-popover__title"><span className="nc-popover__bell" aria-hidden="true"><FiBell /></span><div><h2>Notificaciones</h2><p aria-live="polite">{summaryError ? "No pudimos actualizar el conteo" : resumen.sin_leer === null ? "Consultando contadores…" : resumen.sin_leer ? `${resumen.sin_leer} ${resumen.sin_leer === 1 ? "aviso sin leer" : "avisos sin leer"}` : "Estás al día con tus avisos"}</p></div></div>
            <button type="button" ref={closeRef} className="nc-icon-button" aria-label="Cerrar notificaciones" onClick={() => { setOpen(false); triggerRef.current?.focus(); }}><FiX /></button>
          </div>
          <div className="nc-popover__toolbar">
            <div className="nc-tabs" role="group" aria-label="Filtrar notificaciones recientes">
              <button type="button" ref={estado === "todas" ? filterRef : undefined} aria-pressed={estado === "todas"} onClick={() => setEstado("todas")}>Todas</button>
              <button type="button" ref={estado === "sin_leer" ? filterRef : undefined} aria-pressed={estado === "sin_leer"} onClick={() => setEstado("sin_leer")}>Sin leer</button>
            </div>
            <DashboardAction variant="primary" compact type="button" className="nc-bulk-read" disabled={!resumen.sin_leer || marcandoTodas || ocupados.size > 0} onClick={leerTodas}><FiCheckSquare aria-hidden="true" />{marcandoTodas ? "Marcando…" : "Marcar todas como leídas"}</DashboardAction>
          </div>
          {(feedback.text || error) && <div className="nc-popover__feedback"><FormMessage variant={error || feedback.error ? "error" : "success"}>{error || feedback.text}{error && <DashboardAction variant="secondary" compact type="button" className="nc-retry" onClick={actualizar} disabled={cargando}>Volver a intentar</DashboardAction>}</FormMessage></div>}
          {ultimaEliminada && <div className="nc-popover__feedback"><NotificationUndo key={ultimaEliminada.id} onRestored={() => filterRef.current?.focus()} /></div>}
          <div className="nc-popover__list" aria-busy={cargando}>
            {cargando && !datos ? <NotificationLoading />
              : !datos?.notificaciones?.length ? <div className="nc-empty"><FiCheckCircle aria-hidden="true" /><h3>{error ? "No pudimos cargar los avisos" : "Nada pendiente por acá"}</h3><p>{error ? "Volvé a abrir el panel para reintentar." : "Las novedades de tu operación aparecerán aquí."}</p></div>
                : <ul className="nc-list">{datos.notificaciones.map((item) => <NotificationRow key={item.id_notificacion} item={item} compact onRead={leer} onDelete={eliminar} busy={marcandoTodas || ocupados.has(item.id_notificacion)} onNavigate={() => setOpen(false)} />)}</ul>}
          </div>
          <Link className="nc-popover__footer" to={notificationsPath(pathname)} onClick={() => setOpen(false)}>Ver todas las notificaciones</Link>
        </section>, document.body,
      )}
    </div>
  );
}

export default NotificationCenter;
