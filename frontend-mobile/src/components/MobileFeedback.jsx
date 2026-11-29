import { FiAlertCircle, FiAlertTriangle, FiCheckCircle, FiInfo } from "react-icons/fi";
import "./MobileFeedback.css";

const variants = {
  error: { icon: FiAlertCircle, title: "No pudimos completar la acción" },
  success: { icon: FiCheckCircle, title: "Listo" },
  warning: { icon: FiAlertTriangle, title: "Atención" },
  info: { icon: FiInfo, title: "Información" },
};

export default function MobileFeedback({ variant = "info", title, children, role, className = "" }) {
  const tone = variant === "ok" ? "success" : Object.hasOwn(variants, variant) ? variant : "info";
  const { icon: Icon, title: defaultTitle } = variants[tone];
  return <div className={`mobile-feedback mobile-feedback--${tone}${className ? ` ${className}` : ""}`} role={role || (tone === "error" ? "alert" : "status")}>
    <Icon aria-hidden="true" /><div className="mobile-feedback__content"><strong>{title || defaultTitle}</strong><div>{children}</div></div>
  </div>;
}
