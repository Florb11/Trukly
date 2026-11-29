import { useId, useState } from "react";
import { distributionSegments } from "../../utils/analytics";
import BentoPanel from "./BentoPanel";
import AnimatedNumber from "./AnimatedNumber";

export default function DistributionPanel({ title, subtitle, items, totalLabel = "Total" }) {
  const { total, items: segments } = distributionSegments(items);
  const [selected, setSelected] = useState(null);
  const selectedItem = segments.find((item) => item.label === selected);
  const id = useId();
  const circumference = 2 * Math.PI * 45;
  return <BentoPanel title={title} subtitle={subtitle}>
    <div className="analytics-distribution">
      <div className="analytics-ring">
        <svg viewBox="0 0 120 120" role="img" aria-labelledby={id}><title id={id}>{title}: {total ? segments.map((item) => `${item.label}: ${item.value}`).join(", ") : "Sin actividad registrada"}</title>
          <circle cx="60" cy="60" r="45" className="analytics-ring__track" />
          {segments.filter((item) => item.value > 0).map((item) => <circle key={item.label} cx="60" cy="60" r="45" className={`analytics-ring__segment analytics-color--${item.tone || "blue"}`} strokeDasharray={`${item.share * circumference} ${circumference}`} strokeDashoffset={-item.offset * circumference} opacity={!selectedItem || selectedItem.label === item.label ? 1 : .25}><title>{item.label}: {item.value} ({Math.round(item.share * 100)}%)</title></circle>)}
        </svg>
        <div className="analytics-ring__center" aria-live="polite"><strong><AnimatedNumber value={selectedItem ? selectedItem.value : total} /></strong><span>{selectedItem ? selectedItem.label : totalLabel}</span></div>
      </div>
      <ul className="analytics-legend">{segments.map((item) => <li key={item.label}><button type="button" aria-pressed={selected === item.label} onClick={() => setSelected(selected === item.label ? null : item.label)}><span className={`analytics-dot analytics-color--${item.tone || "blue"}`} /><span>{item.label}</span><strong>{item.value.toLocaleString("es-AR")}</strong></button></li>)}</ul>
    </div>
    {!total && <p className="analytics-empty">Todavía no hay actividad para este período.</p>}
  </BentoPanel>;
}
