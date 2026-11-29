import DistributionPanel from "./DistributionPanel";

export default function StatisticsOverview({ summary }) {
  const trips = [
    { label: "Finalizados", value: summary.viajes_finalizados, tone: "teal" },
    { label: "En curso", value: summary.viajes_en_curso, tone: "blue" },
    ...(summary.viajes_aceptados != null ? [{ label: "Aceptados", value: summary.viajes_aceptados, tone: "violet" }] : []),
    ...(summary.viajes_pendientes != null ? [{ label: "Pendientes", value: summary.viajes_pendientes, tone: "amber" }] : []),
    { label: "Cancelados", value: summary.viajes_cancelados, tone: "rose" },
  ];
  const active = summary.reportes_activos ?? ((summary.reportes_pendientes ?? 0) + (summary.reportes_en_revision ?? 0));
  const resolved = summary.reportes_resueltos ?? 0;
  const others = summary.total_reportes == null ? null : Math.max(0, summary.total_reportes - active - resolved);
  return <div className="analytics-bento analytics-bento--equal">
    <DistributionPanel title="Distribución de viajes" subtitle="Estados actuales de la actividad consultada" items={trips} totalLabel="viajes" />
    <DistributionPanel title="Resolución de reportes" subtitle="Reportes resueltos y casos activos" items={[{label:"Resueltos",value:resolved,tone:"teal"},{label:"Activos",value:active,tone:"amber"},...(others != null ? [{label:"Cancelados",value:others,tone:"rose"}] : [])]} totalLabel="reportes" />
  </div>;
}
