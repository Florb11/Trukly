import { FiEye, FiEdit2, FiPlus, FiCheck, FiMinusCircle, FiSend, FiRepeat, FiTrash2, FiX, FiSettings, FiSave, FiArrowLeft, FiRefreshCw, FiDownload, FiCamera, FiLoader } from "react-icons/fi";
import "./DashboardAction.css";

const actions = {
  view: ["secondary", FiEye], edit: ["warning", FiEdit2], create: ["success", FiPlus],
  activate: ["success", FiCheck], deactivate: ["danger", FiMinusCircle],
  send: ["primary", FiSend], status: ["warning", FiRepeat], delete: ["danger", FiTrash2],
  cancel: ["danger", FiX], manage: ["primary", FiSettings], confirm: ["success", FiCheck],
  save: ["success", FiSave], back: ["secondary", FiArrowLeft], close: ["secondary", FiX],
  retry: ["primary", FiRefreshCw], download: ["primary", FiDownload], photo: ["warning", FiCamera],
};
const variantIcons = { primary: FiSettings, secondary: FiEye, success: FiCheck, warning: FiEdit2, danger: FiX };

export default function DashboardAction({
  as: Component = "button", action, variant = "primary", icon, compact = false,
  size, loading = false, disabled, className = "", children, ...props
}) {
  const [color, DefaultIcon] = actions[action] || [variant, variantIcons[variant] || FiSettings];
  const Icon = loading ? FiLoader : icon === false ? null : icon || DefaultIcon;
  return <Component {...props} disabled={disabled || loading || undefined}
    aria-busy={loading || props["aria-busy"] || undefined}
    data-action={action}
    className={`dashboard-action dashboard-action--${color}${compact || size === "small" ? " dashboard-action--compact" : ""}${className ? ` ${className}` : ""}`}>
    {Icon && <Icon aria-hidden="true" className={loading ? "dashboard-action__loading" : undefined} />}
    {children}
  </Component>;
}
