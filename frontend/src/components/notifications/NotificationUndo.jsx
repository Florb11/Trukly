import DashboardAction from "../DashboardAction";
import { useState } from "react";
import { FiTrash2, FiX } from "react-icons/fi";
import { useNotifications } from "../../context/NotificationsContext";
import FormMessage from "../FormMessage";

export default function NotificationUndo({ onRestored }) {
  const { ultimaEliminada, ocupados, marcandoTodas, restaurarNotificacion, cerrarAvisoEliminacion } = useNotifications();
  const [error, setError] = useState("");
  const restaurar = async () => {
    setError("");
    try { if (await restaurarNotificacion()) onRestored?.(); }
    catch (failure) { setError(failure.message); }
  };
  if (!ultimaEliminada) return null;
  return <div className="nc-undo-wrap">
    <div className="nc-undo" role="status"><FiTrash2 aria-hidden="true" />
      <span>Notificación eliminada.<small>{ultimaEliminada.titulo}</small></span>
      <DashboardAction action="retry" variant="primary" compact type="button" className="nc-text-button" disabled={marcandoTodas || ocupados.has(ultimaEliminada.id)} onClick={restaurar}>Deshacer</DashboardAction>
      <button type="button" className="nc-icon-button" aria-label="Cerrar aviso de eliminación" onClick={cerrarAvisoEliminacion}><FiX /></button>
    </div>
    {error && <FormMessage variant="error">{error}</FormMessage>}
  </div>;
}
