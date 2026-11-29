export default function BentoPanel({ title, subtitle, eyebrow, children, className = "", action }) {
  const illuminate = (event) => {
    const rect = event.currentTarget.getBoundingClientRect();
    event.currentTarget.style.setProperty("--bento-x", `${event.clientX - rect.left}px`);
    event.currentTarget.style.setProperty("--bento-y", `${event.clientY - rect.top}px`);
  };
  return <article className={`analytics-panel ${className}`} onPointerMove={illuminate}>
    <header className="analytics-panel__heading"><div>{eyebrow && <span className="analytics-eyebrow">{eyebrow}</span>}<h2>{title}</h2>{subtitle && <p>{subtitle}</p>}</div>{action}</header>
    {children}
  </article>;
}
