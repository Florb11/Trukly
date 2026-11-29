import "./DashboardAction.css";

export default function DashboardAction({ as: Component = "button", variant = "primary", compact = false, className = "", children, ...props }) {
  return <Component {...props} className={`dashboard-action dashboard-action--${variant}${compact ? " dashboard-action--compact" : ""}${className ? ` ${className}` : ""}`}>{children}</Component>;
}
