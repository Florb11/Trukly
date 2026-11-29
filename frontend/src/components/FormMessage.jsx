import { FiAlertCircle, FiAlertTriangle, FiCheckCircle, FiInfo } from "react-icons/fi";
import "./FormMessage.css";

const variants = {
  success: { icon: FiCheckCircle, title: "Éxito" },
  info: { icon: FiInfo, title: "Información" },
  warning: { icon: FiAlertTriangle, title: "Atención" },
  error: { icon: FiAlertCircle, title: "Error" },
};

function FormMessage({ variant = "info", title, children, announce = true }) {
  if (!children) return null;
  const config = variants[variant] || variants.info;
  const Icon = config.icon;

  return (
    <div className={`form-message form-message--${variant}`}
      role={announce ? (variant === "error" ? "alert" : "status") : "note"}>
      <Icon aria-hidden="true" />
      <p><strong>{title || config.title}</strong><span aria-hidden="true"> · </span>{children}</p>
    </div>
  );
}

export default FormMessage;
