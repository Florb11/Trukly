import { useEffect, useRef } from "react";
import { FiX } from "react-icons/fi";

export default function AdminViajesDialog({ id, title, kicker, onClose, busy = false, suspended = false, children, footer }) {
  const dialog = useRef(null);
  const close = useRef(null);
  const current = useRef({ onClose, busy, suspended });
  useEffect(() => { current.current = { onClose, busy, suspended }; }, [onClose, busy, suspended]);
  useEffect(() => {
    if (suspended) return;
    const previousFocus = document.activeElement;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    close.current?.focus();
    const onKeyDown = (event) => {
      if (current.current.suspended) return;
      if (event.key === "Escape" && !current.current.busy) { event.preventDefault(); current.current.onClose(); }
      if (event.key !== "Tab") return;
      const controls = [...(dialog.current?.querySelectorAll('button:not(:disabled), a[href], input:not(:disabled), textarea:not(:disabled), select:not(:disabled), [tabindex="0"]') || [])];
      const first = controls[0], last = controls.at(-1);
      if (!first) { event.preventDefault(); return; }
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = previousOverflow;
      if (previousFocus?.isConnected) previousFocus.focus();
    };
  }, [suspended]);
  return <div className="admin-viajes-modal-backdrop">
    <section className="admin-viajes-modal" ref={dialog} role="dialog" aria-modal={!suspended || undefined} aria-labelledby={`${id}-title`} aria-busy={busy} inert={suspended || undefined}>
      <header className="admin-viajes-modal__header"><div><span className="admin-viajes-modal__kicker">{kicker}</span><h2 id={`${id}-title`}>{title}</h2></div><button ref={close} type="button" className="admin-viajes-modal__close" aria-label="Cerrar" title="Cerrar" onClick={onClose} disabled={busy}><FiX aria-hidden="true" /></button></header>
      <div className="admin-viajes-modal__body">{children}</div>
      <footer className="admin-viajes-modal__footer">{footer}</footer>
    </section>
  </div>;
}
