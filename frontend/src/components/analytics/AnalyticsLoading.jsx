export default function AnalyticsLoading() {
  return <div className="analytics-loading" role="status"><span className="analytics-sr-only">Cargando tu actividad…</span><div className="analytics-loading__metrics" aria-hidden="true">{[0,1,2,3].map(i=><i key={i}/>)}</div><div className="analytics-loading__panels" aria-hidden="true"><i/><i/></div></div>;
}
