import { reportesMasRecientes } from "../utils/ordenChofer";
import DashboardAction from "../components/DashboardAction";
import ReportActivity from "../components/analytics/ReportActivity";
import BentoPanel from "../components/analytics/BentoPanel";
import DashboardBarChart from "../components/dashboard/DashboardBarChart";
import { buildWeeklyActivityFromItems } from "../utils/activityChart";
import AnalyticsLoading from "../components/analytics/AnalyticsLoading";
import DistributionPanel from "../components/analytics/DistributionPanel";
import MetricCard from "../components/MetricCard";
import FormMessage from "../components/FormMessage";
import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { FaTools, FaClipboardList, FaCheckCircle, FaExclamationTriangle } from "react-icons/fa";
import { useAuth } from "../context/AuthContext";
import NotificationPromptCard from "../components/NotificationPromptCard";
import { fetchConToken } from "../utils/fetchConToken";
import "./DashboardMecanicoPage.css";

function DashboardMecanicoPage({ request = fetchConToken }) {
  const { usuario } = useAuth();
  const [reportes, setReportes] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");

  const cargarReportes = useCallback(async () => {
    try {
      setCargando(true);
      setError("");

      const resultado = await request(
        `${import.meta.env.VITE_API_URL || "http://localhost:5000"}/api/mecanico/reportes`,
        {
          method: "GET",
        }
      );

      if (!resultado) return;

      const { respuesta, data } = resultado;

      if (!respuesta.ok) {
        throw new Error(
          data.mensaje || data.msg || "Error al cargar los reportes del mecánico"
        );
      }

      setReportes(data.reportes || []);
    } catch (error) {
      setError(error.message);
    } finally {
      setCargando(false);
    }
  }, [request]);

  useEffect(() => {
    const tarea = window.setTimeout(cargarReportes, 0);
    return () => window.clearTimeout(tarea);
  }, [cargarReportes]);

  const reportesAsignados = reportes.length;

  const reportesPendientes = reportes.filter(
    (reporte) => ["pendiente", "en revision"].includes(reporte.estado)
  ).length;

  const reportesResueltos = reportes.filter(
    (reporte) => reporte.estado === "resuelto"
  ).length;

  const ultimosReportesAbiertos = reportesMasRecientes(reportes)
    .filter((reporte) => ["pendiente", "en revision"].includes(reporte.estado))
    .slice(0, 3);

  const nombreMecanico = usuario?.nombre || usuario?.username || "mecanico";

  if (cargando) {
    return (
      <section className="mecanico-dashboard analytics-page">
        <AnalyticsLoading />
      </section>
    );
  }

  if (error) return <section className="mecanico-dashboard analytics-page"><h1>Mantenimiento</h1><FormMessage variant="error">{error}</FormMessage><DashboardAction action="retry" variant="secondary" type="button" className="analytics-retry" onClick={cargarReportes}>Volver a intentar</DashboardAction></section>;

  return (
    <section className="mecanico-dashboard analytics-page">
      <div className="mecanico-dashboard__header trukly-page-heading">
        <div>
          <span>Panel de mecánico</span>
          <p className="mecanico-dashboard__welcome dashboard-welcome">
            Bienvenido, {nombreMecanico}
          </p>
          <h1>Mantenimiento</h1>
          <p>
            Desde acá podés revisar los reportes asignados, controlar trabajos
            pendientes y marcar reparaciones como resueltas.
          </p>
        </div>

        <div className="mecanico-dashboard__header-icon">
          <FaTools />
        </div>
      </div>

      {error && (
        <FormMessage variant="error">
          {error}
        </FormMessage>
      )}

      <div className="mecanico-dashboard__cards">
        <MetricCard label="Reportes asignados" value={reportesAsignados} detail="Total de fallas asignadas a tu usuario." icon={<FaClipboardList />} tone="violet" />

        <MetricCard label="Pendientes" value={reportesPendientes} detail="Reportes que todavía necesitan revisión." icon={<FaExclamationTriangle />} tone="amber" />

        <MetricCard label="Resueltos" value={reportesResueltos} detail="Reparaciones finalizadas correctamente." icon={<FaCheckCircle />} tone="slate" />
      </div>

      <div className="analytics-bento analytics-bento--equal">
        <DistributionPanel title="Estado de mis reportes" subtitle="Todos los reportes asignados" totalLabel="reportes" items={[{label:"Resueltos",value:reportesResueltos,tone:"teal"},{label:"Pendientes",value:reportes.filter(r=>r.estado==="pendiente").length,tone:"amber"},{label:"En revisión",value:reportes.filter(r=>r.estado==="en revision").length,tone:"blue"},{label:"Cancelados",value:reportes.filter(r=>r.estado==="cancelado").length,tone:"rose"}]} />
        <BentoPanel title="Actividad de reportes" subtitle="Reportes creados en los últimos 7 días"><DashboardBarChart data={buildWeeklyActivityFromItems(reportes, reporte => reporte.fecha_hora)} /></BentoPanel>
      </div>
      <NotificationPromptCard
        to="/dashboardMechanic/notificaciones"
        tone="mechanic"
      />

      <div className="mecanico-dashboard__content">
        <article className="mecanico-panel">
          <div className="mecanico-panel__header">
            <div>
              <span>Actividad reciente</span>
              <h2>Últimos reportes abiertos</h2>
            </div>

            <DashboardAction action="view" variant="secondary" as={Link} to="/dashboardMechanic/reportes" className="mecanico-panel__link">
              Ver todos
            </DashboardAction>
          </div>

          <ReportActivity reports={ultimosReportesAbiertos} />
        </article>

        <article className="mecanico-panel mecanico-panel--info">
          <span>Próxima acción recomendada</span>
          <h2>Revisar reportes pendientes</h2>
          <p>
            Entrá a la sección de reportes asignados para ver el detalle de cada
            falla y resolverla con una nota de reparación.
          </p>

          <DashboardAction action="manage" variant="primary" as={Link} to="/dashboardMechanic/reportes" className="mecanico-main-action">
            Ir a reportes
          </DashboardAction>
        </article>
      </div>
    </section>
  );
}

export default DashboardMecanicoPage;
