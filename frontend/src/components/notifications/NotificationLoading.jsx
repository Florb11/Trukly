export default function NotificationLoading() {
  return <div className="nc-skeleton" role="status">
    {[1, 2, 3].map((row) => <div className="nc-skeleton__row" key={row} aria-hidden="true"><span /><div><i /><i /><i /></div></div>)}
    <p>Conectando con tus notificaciones…</p>
  </div>;
}
