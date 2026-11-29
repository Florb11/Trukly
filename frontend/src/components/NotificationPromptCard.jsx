import DashboardAction from "./DashboardAction";
import { Link } from "react-router-dom";
import { FaBell, FaArrowRight } from "react-icons/fa";
import { useNotifications } from "../context/NotificationsContext";
import "./NotificationPromptCard.css";

function NotificationPromptCard({ to, tone = "mechanic", title = "Centro de avisos" }) {
  const { resumen, ultimaNotificacion, cargando, error } = useNotifications();
  const cantidad = resumen.sin_leer;
  const mensaje = cargando ? "Revisando tus avisos…" : error ? "No se pudieron consultar tus avisos ahora."
    : cantidad ? `Tenés ${cantidad} ${cantidad === 1 ? "notificación sin leer" : "notificaciones sin leer"}.`
      : "Estás al día. Podés consultar el historial cuando lo necesites.";

  return (
    <article className={`notification-prompt notification-prompt--${tone}`}>
      <div className="notification-prompt__icon"><FaBell /></div>
      <div className="notification-prompt__content"><span>{title}</span><h2>{mensaje}</h2>
        {ultimaNotificacion && <p>Último aviso: <strong>{ultimaNotificacion.titulo}</strong></p>}
      </div>
      <DashboardAction variant="secondary" as={Link} to={to} className="notification-prompt__action">Ver notificaciones<FaArrowRight /></DashboardAction>
    </article>
  );
}

export default NotificationPromptCard;
