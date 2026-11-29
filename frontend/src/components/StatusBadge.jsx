import { FiAlertCircle, FiCalendar, FiCheck, FiClock, FiMinusCircle, FiSearch, FiTool, FiTruck, FiX } from "react-icons/fi";
import { statusAppearance } from "../utils/statusAppearance";
import "./StatusBadge.css";

const icons = { alert: FiAlertCircle, calendar: FiCalendar, check: FiCheck, clock: FiClock, minus: FiMinusCircle, search: FiSearch, tool: FiTool, truck: FiTruck, x: FiX };

export default function StatusBadge({ state, children }) {
  const appearance = statusAppearance(state);
  const Icon = icons[appearance.icon];
  return <span className={`status-badge status-badge--${appearance.tone}`}><Icon aria-hidden="true" />{children ?? appearance.label}</span>;
}
