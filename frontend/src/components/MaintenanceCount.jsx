import { FiCheck, FiClock, FiMinus } from "react-icons/fi";
import "./StatusBadge.css";
import "./MaintenanceCount.css";

export default function MaintenanceCount({ value = 0, kind = "pending" }) {
  const count = Number(value) || 0;
  const pending = kind === "pending";
  const tone = count === 0 ? "neutral" : pending ? "warning" : "success";
  const Icon = count === 0 ? FiMinus : pending ? FiClock : FiCheck;
  const label = pending
    ? (count === 1 ? "reporte pendiente" : "reportes pendientes")
    : (count === 1 ? "reparación realizada" : "reparaciones realizadas");
  return <span className={`status-badge status-badge--${tone} maintenance-count`} aria-label={`${count} ${label}`}>
    <Icon aria-hidden="true" />{count}
  </span>;
}
