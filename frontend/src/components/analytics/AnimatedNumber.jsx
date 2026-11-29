import { useEffect, useRef } from "react";

export default function AnimatedNumber({ value }) {
  const element = useRef(null);
  const previous = useRef(0);
  const numeric = typeof value === "number" && Number.isFinite(value);
  const format = (number) => new Intl.NumberFormat("es-AR", { maximumFractionDigits: 2 }).format(number);
  useEffect(() => {
    if (!numeric) return;
    const target = element.current;
    const from = previous.current;
    previous.current = value;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    let frame, start;
    const finish = () => { cancelAnimationFrame(frame); if (target) target.textContent = format(value); };
    if (reduced.matches || value === from) { finish(); return; }
    const tick = (now) => {
      start ??= now;
      const progress = Math.min(1, (now - start) / 650);
      const current = from + (value - from) * (1 - (1 - progress) ** 3);
      target.textContent = format(Number.isInteger(value) ? Math.round(current) : current);
      if (progress < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    reduced.addEventListener("change", finish);
    return () => { cancelAnimationFrame(frame); reduced.removeEventListener("change", finish); };
  }, [value, numeric]);
  if (!numeric) return value ?? "—";
  return <span className="animated-number"><span ref={element} aria-hidden="true">{format(value)}</span><span className="analytics-sr-only">{format(value)}</span></span>;
}
