import { FiArrowRight, FiCheck, FiClock, FiMinusCircle, FiRefreshCw, FiSearch, FiX } from "react-icons/fi";
import "./MobileWorkspace.css";

export default function MobileAction({ as: Component = "button", tone = "primary", icon: Icon = FiArrowRight, className = "", children, ...props }) {
  return <Component {...props} className={`mobile-action mobile-action--${tone}${className ? ` ${className}` : ""}`}><Icon aria-hidden="true" />{children}</Component>;
}

export function MobileRefresh({ onClick }) {
  return <button type="button" className="mobile-workspace-refresh" onClick={onClick} title="Actualizar reportes" aria-label="Actualizar reportes"><FiRefreshCw aria-hidden="true" /></button>;
}

export function MobileStatus({ state, children }) {
  const normalized = String(state || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
  const tone = ["resuelto", "finalizado", "activo"].includes(normalized) ? "success" : normalized === "aceptado" ? "accepted" : ["en curso", "en revision"].includes(normalized) ? "info" : normalized === "cancelado" ? "danger" : normalized === "pendiente" ? "warning" : "neutral";
  const label = normalized === "en revision" ? "En revisión" : normalized === "en curso" ? "En curso" : state ? state.charAt(0).toUpperCase() + state.slice(1) : "Sin estado";
  const Icon = tone === "danger" ? FiX : ["success", "accepted"].includes(tone) ? FiCheck  : normalized === "en revision" ? FiSearch : tone === "neutral" ? FiMinusCircle : FiClock;
  return <span className={`mobile-state mobile-state--${tone}`}><Icon aria-hidden="true" />{children || label}</span>;
}

export function MobileMetric({ value, label, icon: Icon, tone = "blue" }) {
  return <article className={`mobile-metric mobile-metric--${tone}`}><span>{label}</span><strong>{value}</strong><Icon aria-hidden="true" /></article>;
}
