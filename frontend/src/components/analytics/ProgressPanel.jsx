import BentoPanel from "./BentoPanel";
import AnimatedNumber from "./AnimatedNumber";

export default function ProgressPanel({ title, subtitle, items }) {
  return <BentoPanel title={title} subtitle={subtitle}><div className="analytics-progress">{items.map((item) => {
    const numeric = Number(item.value);
    const percent = Number.isFinite(numeric) ? Math.min(100, Math.max(0, numeric)) : 0;
    return <div key={item.label}><div className="analytics-progress__label"><span>{item.label}</span><strong><AnimatedNumber value={percent} />%</strong></div><div className="analytics-progress__track" role="progressbar" aria-label={item.label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent}><span className={`analytics-color--${item.tone || "blue"}`} style={{width:`${percent}%`}} /></div></div>;
  })}</div></BentoPanel>;
}
