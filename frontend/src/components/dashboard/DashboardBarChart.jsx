import "./DashboardBarChart.css";

function DashboardBarChart({ data = [] }) {
  const chartData = data.map((item) => ({ ...item, value: Math.max(0, Number(item.value) || 0) }));
  const maxValue = Math.max(...chartData.map((item) => item.value), 1);
  const hasActivity = chartData.some((item) => item.value > 0);
  return <figure className="dashboard-bar-chart" aria-label="Actividad de los últimos 7 días">
    <div className="dashboard-bar-chart__plot" role="list" aria-label="Cantidad por día">{chartData.map((item) => <div className="dashboard-bar-chart__item" role="listitem" key={item.date || item.label} title={`${item.date || item.label}: ${item.value}`}>
      <span className="dashboard-bar-chart__value">{item.value}</span>
      <div className="dashboard-bar-chart__track"><span className="dashboard-bar-chart__bar" style={{height:`${item.value / maxValue * 100}%`}} /></div>
      <span className="dashboard-bar-chart__label">{item.label}</span>
    </div>)}</div>
    {!hasActivity && <figcaption className="dashboard-bar-chart__empty">Sin actividad en los últimos 7 días.</figcaption>}
  </figure>;
}
export default DashboardBarChart;
