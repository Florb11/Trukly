import AnimatedNumber from "./analytics/AnimatedNumber";
import "./MetricCard.css";

const tones = { info: "cyan", blue: "blue", cyan: "cyan", success: "teal", green: "teal", teal: "teal", warning: "amber", orange: "amber", amber: "amber", violet: "violet", danger: "rose", rose: "rose", dark: "slate", slate: "slate" };

export default function MetricCard({ label, value, detail, icon, tone = "blue" }) {
  const illuminate = (event) => {
    const bounds = event.currentTarget.getBoundingClientRect();
    event.currentTarget.style.setProperty("--metric-x", `${event.clientX - bounds.left}px`);
    event.currentTarget.style.setProperty("--metric-y", `${event.clientY - bounds.top}px`);
  };
  return <article onPointerMove={illuminate} className={`metric-card metric-card--${tones[tone] || "blue"}`}>
    <div className="metric-card__content">
      <strong className="metric-card__value"><AnimatedNumber value={value} /></strong>
      <span className="metric-card__label">{label}</span>
      {detail != null && detail !== "" && <p className="metric-card__detail">{detail}</p>}
    </div>
    {icon && <div className="metric-card__watermark" aria-hidden="true">{icon}</div>}
  </article>;
}
