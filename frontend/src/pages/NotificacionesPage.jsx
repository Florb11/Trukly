import DashboardAction from "../components/DashboardAction";
import { Fragment, useEffect, useMemo, useRef, useState } from "react";
import { FiBell, FiCheckSquare, FiChevronLeft, FiChevronRight, FiInbox, FiRefreshCw, FiSearch, FiX } from "react-icons/fi";
import { useNotifications } from "../context/NotificationsContext";
import useNotificationsList from "../hooks/useNotificationsList";
import { notificationDay } from "../utils/notifications";
import NotificationRow from "../components/notifications/NotificationRow";
import NotificationUndo from "../components/notifications/NotificationUndo";
import NotificationLoading from "../components/notifications/NotificationLoading";
import FormMessage from "../components/FormMessage";
import "../components/notifications/NotificationCenter.css";
import "./NotificacionesPage.css";

const initialFilters = { pagina: 1, por_pagina: 10, estado: "todas", buscar: "", mes: "", orden: "recientes" };

function NotificacionesPage() {
  const [filters, setFilters] = useState(initialFilters);
  const [feedback, setFeedback] = useState({ text: "", error: false });
  const activeFilterRef = useRef(null);
  const listRef = useRef(null);
  const { resumen, error: summaryError, ocupados, marcandoTodas, actualizar, marcarComoLeida, marcarTodasComoLeidas, eliminarNotificacion, ultimaEliminada } = useNotifications();
  const { datos, cargando, error } = useNotificationsList(filters);
  useEffect(() => { listRef.current?.scrollTo({ top: 0 }); }, [filters]);
  const pagination = datos?.paginacion || { pagina: 1, por_pagina: filters.por_pagina, total: 0, total_paginas: 1 };
  const groups = useMemo(() => {
    const result = new Map();
    for (const item of datos?.notificaciones || []) {
      const day = notificationDay(item);
      if (!result.has(day)) result.set(day, []);
      result.get(day).push(item);
    }
    return [...result];
  }, [datos]);

  const changeFilter = (key, value) => {
    setFilters((previous) => ({ ...previous, [key]: value, pagina: 1 }));
    setFeedback({ text: "", error: false });
  };
  const read = async (item) => {
    try {
      if (!await marcarComoLeida(item.id_notificacion)) return;
      setFeedback({ text: "Notificación marcada como leída.", error: false });
      activeFilterRef.current?.focus();
    } catch (failure) { setFeedback({ text: failure.message, error: true }); }
  };
  const readAll = async () => {
    try {
      if (!await marcarTodasComoLeidas()) return;
      setFeedback({ text: "Tus avisos se marcaron como leídos. Podés seguir consultándolos en el historial.", error: false });
      activeFilterRef.current?.focus();
    } catch (failure) { setFeedback({ text: failure.message, error: true }); }
  };
  const remove = async (item) => {
    setFeedback({ text: "", error: false });
    try {
      if (await eliminarNotificacion(item)) activeFilterRef.current?.focus();
    } catch (failure) { setFeedback({ text: failure.message, error: true }); }
  };

  const tabs = [
    { value: "todas", label: "Todas", count: resumen.total },
    { value: "sin_leer", label: "Sin leer", count: resumen.sin_leer },
    { value: "leidas", label: "Leídas", count: resumen.leidas },
  ];
  const hasFilters = filters.buscar || filters.mes || filters.estado !== "todas" || filters.orden !== "recientes";
  const start = pagination.total ? (pagination.pagina - 1) * pagination.por_pagina + 1 : 0;
  const end = Math.min(pagination.pagina * pagination.por_pagina, pagination.total);

  return (
    <section className="nc-theme nc-page" aria-labelledby="notifications-title">
      <header className="nc-page__heading">
        <div className="nc-page__title"><span className="nc-page__heading-icon" aria-hidden="true"><FiBell /></span>
          <div><span className="nc-eyebrow">Tu centro de actividad</span><h1 id="notifications-title">Notificaciones</h1><p>Viajes, reportes y novedades de tu operación, en un solo lugar.</p></div>
        </div>
        <div className="nc-page__actions">
          <button type="button" className="nc-icon-button" onClick={actualizar} disabled={cargando} aria-label="Actualizar notificaciones" title="Actualizar notificaciones"><FiRefreshCw /></button>
          <DashboardAction variant="primary" type="button" className="nc-primary-button" disabled={!resumen.sin_leer || marcandoTodas || ocupados.size > 0} onClick={readAll} title="Marcar todos tus avisos como leídos, incluido el historial."><FiCheckSquare aria-hidden="true" />{marcandoTodas ? "Marcando…" : "Marcar todas como leídas"}</DashboardAction>
        </div>
      </header>

      {(error || feedback.text) && <FormMessage variant={error || feedback.error ? "error" : "success"}>{error || feedback.text}{error && <DashboardAction variant="secondary" compact type="button" className="nc-retry" onClick={actualizar} disabled={cargando}>Volver a intentar</DashboardAction>}</FormMessage>}
      {ultimaEliminada && <NotificationUndo key={ultimaEliminada.id} onRestored={() => activeFilterRef.current?.focus()} />}

      <div className="nc-inbox">
        <div className="nc-inbox__tabs">
          <div className="nc-tabs" role="group" aria-label="Estado de las notificaciones">
            {tabs.map((tab) => <button type="button" key={tab.value} ref={tab.value === filters.estado ? activeFilterRef : undefined} aria-pressed={filters.estado === tab.value} onClick={() => changeFilter("estado", tab.value)}>{tab.label}<span className={tab.value === "sin_leer" && tab.count > 0 ? "nc-count nc-count--unread" : "nc-count"} aria-label={tab.count === null ? "Conteo no disponible" : undefined}>{tab.count?.toLocaleString("es-AR") ?? "—"}</span></button>)}
          </div>
          <span className="nc-inbox__summary">{summaryError ? "No pudimos actualizar el conteo" : resumen.sin_leer === null ? "Consultando contadores…" : resumen.sin_leer ? `${resumen.sin_leer} sin leer` : "Todo al día"}</span>
        </div>

        <div className="nc-filters">
          <label className="nc-search"><FiSearch aria-hidden="true" /><span className="nc-sr-only">Buscar notificaciones</span>
            <input type="search" value={filters.buscar} onChange={(event) => changeFilter("buscar", event.target.value)} placeholder="Buscar en tus avisos…" maxLength={120} />
          </label>
          <label className="nc-filter-field"><span>Mes</span><input type="month" value={filters.mes} onChange={(event) => changeFilter("mes", event.target.value)} aria-label="Filtrar por mes" /></label>
          <label className="nc-filter-field"><span>Orden</span><select value={filters.orden} onChange={(event) => changeFilter("orden", event.target.value)} aria-label="Ordenar notificaciones"><option value="recientes">Más recientes</option><option value="antiguas">Más antiguas</option></select></label>
          {hasFilters && <button type="button" className="nc-text-button nc-clear" onClick={() => setFilters(initialFilters)}><FiX aria-hidden="true" />Limpiar</button>}
        </div>

        <div className="nc-inbox__scroll" ref={listRef} tabIndex="0" role="region" aria-label="Lista de notificaciones" aria-busy={cargando}>
          {cargando && datos && <div className="nc-updating" role="status">Actualizando avisos…</div>}
          {cargando && !datos ? <NotificationLoading />
            : groups.length ? <ul className="nc-list">{groups.map(([day, items]) => <Fragment key={day}><li className="nc-date-divider">{day}</li>{items.map((item) => <NotificationRow key={item.id_notificacion} item={item} onRead={read} onDelete={remove} busy={marcandoTodas || ocupados.has(item.id_notificacion)} />)}</Fragment>)}</ul>
              : <div className="nc-empty"><FiInbox aria-hidden="true" /><h2>{error ? "No pudimos cargar tus avisos" : hasFilters ? "No encontramos coincidencias" : "Estás al día"}</h2><p>{error ? "Probá actualizar para volver a intentarlo." : hasFilters ? "Cambiá la búsqueda o los filtros para ver otros avisos." : "Las novedades de tu operación aparecerán aquí."}</p>{hasFilters && !error && <button type="button" className="nc-text-button" onClick={() => setFilters(initialFilters)}>Ver todos los avisos</button>}</div>}
        </div>

        <footer className="nc-pagination">
          <div><span aria-live="polite">{cargando ? "Actualizando…" : `${start}–${end} de ${pagination.total} avisos`}</span>
            <label>Por página<select aria-label="Notificaciones por página" value={filters.por_pagina} onChange={(event) => changeFilter("por_pagina", Number(event.target.value))}><option value="10">10</option><option value="20">20</option></select></label>
          </div>
          <nav aria-label="Páginas de notificaciones"><button type="button" className="nc-icon-button" aria-label="Página anterior" disabled={cargando || pagination.pagina <= 1} onClick={() => setFilters((previous) => ({ ...previous, pagina: pagination.pagina - 1 }))}><FiChevronLeft /></button><span>Página {pagination.pagina} de {pagination.total_paginas}</span><button type="button" className="nc-icon-button" aria-label="Página siguiente" disabled={cargando || pagination.pagina >= pagination.total_paginas} onClick={() => setFilters((previous) => ({ ...previous, pagina: pagination.pagina + 1 }))}><FiChevronRight /></button></nav>
        </footer>
      </div>
      <p className="nc-history-note">Marcá los avisos que ya leíste y eliminá los que no necesitás. Podés deshacer la última eliminación.</p>
    </section>
  );
}

export default NotificacionesPage;
