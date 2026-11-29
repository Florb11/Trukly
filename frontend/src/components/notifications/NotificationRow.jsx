import DashboardAction from "../DashboardAction";
import { useState } from "react";
import { Link } from "react-router-dom";
import { FiBell, FiCheckCircle, FiChevronDown, FiShield, FiTool, FiTruck } from "react-icons/fi";
import { notificationCategory, notificationDate, notificationFullDate, notificationTime } from "../../utils/notifications";

const icons = { Viajes: FiTruck, Reportes: FiTool, Licencia: FiShield, Sistema: FiBell };

function NotificationRow({ item, onRead, onDelete, busy = false, compact = false, onNavigate }) {
  const [expanded, setExpanded] = useState(false);
  const category = notificationCategory(item.tipo);
  const Icon = icons[category];

  return (
    <li className={`nc-row${item.leida ? " nc-row--read" : " nc-row--unread"}${compact ? " nc-row--compact" : ""}`}>
      <span className="nc-row__icon" aria-hidden="true"><Icon /></span>
      <div className="nc-row__body">
        <button type="button" className="nc-row__toggle" aria-expanded={expanded}
          aria-controls={`notification-detail-${compact ? "preview-" : ""}${item.id_notificacion}`}
          onClick={() => setExpanded((value) => !value)}>
          <span className="nc-row__title">{item.titulo}
            {!item.leida && <span className="nc-row__dot" aria-label="Sin leer" />}
            <FiChevronDown className="nc-row__chevron" aria-hidden="true" />
          </span>
          {!expanded && <span className="nc-row__preview">{item.mensaje}</span>}
        </button>
        <div className="nc-row__meta">
          <span>{category}</span><span aria-hidden="true">·</span>
          <time dateTime={notificationDate(item)?.toISOString()} title={notificationFullDate(item)}>{notificationTime(item)}</time>
          {item.leida ? <span className="nc-row__read-label"><FiCheckCircle aria-hidden="true" />Leída</span>
            : <span className="nc-row__unread-label">Sin leer</span>}
        </div>
        {expanded && (
          <div className="nc-row__detail" id={`notification-detail-${compact ? "preview-" : ""}${item.id_notificacion}`}>
            <p>{item.mensaje}</p>
            {item.accion_url && <DashboardAction action="view" compact as={Link} className="nc-detail-link" to={item.accion_url} onClick={onNavigate}>Ver detalle</DashboardAction>}
          </div>
        )}
      </div>
      <div className="nc-row__actions">
      {!item.leida && (
        <DashboardAction action="confirm" compact type="button" className="nc-row__read" onClick={() => onRead(item)} disabled={busy}
          aria-label={`Marcar como leída: ${item.titulo}`} title="Marcar como leída">
          Marcar leída
        </DashboardAction>
      )}
      <DashboardAction action="delete" compact type="button" className="nc-row__delete" onClick={() => onDelete(item)} disabled={busy}
        aria-label={`Eliminar notificación: ${item.titulo}`} title="Eliminar notificación">Eliminar</DashboardAction>
      </div>
    </li>
  );
}

export default NotificationRow;
