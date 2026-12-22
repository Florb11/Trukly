import { FiTool } from "react-icons/fi";
import StatusBadge from "../StatusBadge";
import { formatearHorarioReporte } from "../../utils/fechaOperativa";
export default function ReportActivity({ reports }) {
  if (!reports.length) return <p className="analytics-empty">No tenés reportes abiertos por ahora.</p>;
  return <ol className="analytics-timeline">{reports.map(report=><li key={report.id_reporte}><span className="analytics-timeline__icon" aria-hidden="true"><FiTool/></span><div className="analytics-timeline__content"><strong>Reporte #{report.id_reporte}</strong><p>{report.descripcion}</p><small>Camión: {report.camion_nombre || report.camion?.matricula || "Sin datos"}{report.fecha_hora ? ` · ${formatearHorarioReporte(report.fecha_hora)}` : ""}</small></div><StatusBadge state={report.estado}/></li>)}</ol>;
}
