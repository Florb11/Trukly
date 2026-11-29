import AnalyticsLoading from "../components/analytics/AnalyticsLoading";
import BentoPanel from "../components/analytics/BentoPanel";
import DistributionPanel from "../components/analytics/DistributionPanel";
import TripActivity from "../components/analytics/TripActivity";
import MetricCard from "../components/MetricCard";
import FormMessage from "../components/FormMessage";
import { useCallback, useEffect, useState } from "react";
import { FaClipboardList, FaClock, FaHome, FaRoute, FaCheckCircle } from "react-icons/fa";
import { useAuth } from "../context/AuthContext";
import DashboardBarChart from "../components/dashboard/DashboardBarChart";
import "./DashboardOperatorPage.css";
import { fetchConToken } from "../utils/fetchConToken";
import { buildWeeklyActivityFromItems } from "../utils/activityChart";

function DashboardOperatorPage({ title = "Panel de operador logístico", request = fetchConToken }) {
  const { usuario } = useAuth();
  const [viajes, setViajes] = useState([]);
  const [estadisticas, setEstadisticas] = useState(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");

  const cargarDatos = useCallback(async () => {
    try {
      setCargando(true);
      setError("");

      const [resViajes, resStats] = await Promise.all([
        request(`${import.meta.env.VITE_API_URL || "http://localhost:5000"}/api/operador/viajes`, {
          method: "GET",
        }),
        request(`${import.meta.env.VITE_API_URL || "http://localhost:5000"}/api/operador/estadisticas?alcance=todos`, {
          method: "GET",
        }),
      ]);

      if (resViajes) {
        const { respuesta, data } = resViajes;
        if (!respuesta.ok) throw new Error(data.mensaje || "No se pudieron cargar los viajes.");
        setViajes(Array.isArray(data) ? data : []);
      }

      if (resStats) {
        const { respuesta, data } = resStats;
        if (!respuesta.ok) throw new Error(data.mensaje || "No se pudieron cargar las estadísticas.");
        setEstadisticas(data);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setCargando(false);
    }
  }, [request]);

  useEffect(() => {
    const tarea = window.setTimeout(cargarDatos, 0);
    return () => window.clearTimeout(tarea);
  }, [cargarDatos]);

  const resumen = estadisticas?.resumen || {};

  const stats = [
    {
      label: "Viajes totales",
      value: resumen.total_viajes ?? 0,
      detail: `${resumen.viajes_en_curso ?? 0} en curso`,
      icon: <FaRoute />,
      tone: "violet",
    },
    {
      label: "Finalizados",
      value: resumen.viajes_finalizados ?? 0,
      detail: `${resumen.viajes_cancelados ?? 0} cancelados`,
      icon: <FaCheckCircle />,
      tone: "slate",
    },
    {
      label: "Pendientes",
      value: resumen.viajes_pendientes ?? 0,
      detail: "Sin aceptar",
      icon: <FaClock />,
      tone: "amber",
    },
    {
      label: "Aceptados",
      value: resumen.viajes_aceptados ?? 0,
      detail: "Pendientes de salida",
      icon: <FaCheckCircle />,
      tone: "teal",
    },
    {
      label: "Reportes activos",
      value:
        (resumen.reportes_pendientes ?? 0) +
        (resumen.reportes_en_revision ?? 0),
      detail: `${resumen.reportes_resueltos ?? 0} resueltos`,
      icon: <FaClipboardList />,
      tone: "amber",
    },
  ];

  const ultimosViajes = [...viajes]
    .sort((a, b) => b.id_viaje - a.id_viaje)
    .slice(0, 5);


  const finalizados = viajes.filter(
    (v) => v.estado?.toLowerCase() === "finalizado",
  ).length;
  const enCurso = viajes.filter(
    (v) => v.estado?.toLowerCase() === "en curso",
  ).length;
  const pendientes = viajes.filter(
    (v) => v.estado?.toLowerCase() === "pendiente",
  ).length;
  const cancelados = viajes.filter(
    (v) => v.estado?.toLowerCase() === "cancelado",
  ).length;

  const actividadSemanal = buildWeeklyActivityFromItems(
    viajes,
    (viaje) => viaje.fecha_salida,
  );

  return (
    <section className="operator-page analytics-page">
      <div className="operator-page__header trukly-page-heading">
        <div>
          <span>Operador logístico</span>
          <p className="dashboard-welcome">Bienvenido, {usuario?.nombre || usuario?.username || "operador"}</p>
          <h1>{title}</h1>
        </div>
        <div className="dashboard-heading-icon" aria-hidden="true"><FaHome /></div>
      </div>

      {cargando ? (
        <AnalyticsLoading />
      ) : error ? (
        <FormMessage variant="error">{error}</FormMessage>
      ) : (
        <>
          <div className="operator-page__grid">
            {stats.map((stat) => (
              <MetricCard key={stat.label} label={stat.label} value={stat.value} detail={stat.detail} icon={stat.icon} tone={stat.tone} />
            ))}
          </div>

          <div className="analytics-bento">
            <BentoPanel title="Actividad semanal" subtitle="Salidas de los últimos 7 días"><DashboardBarChart data={actividadSemanal} /></BentoPanel>

            <DistributionPanel title="Distribución de estados" subtitle="Todos los viajes asignados" totalLabel="viajes" items={[{label:"Finalizados",value:finalizados,tone:"teal"},{label:"En curso",value:enCurso,tone:"blue"},{label:"Aceptados",value:viajes.filter(v=>v.estado?.toLowerCase()==="aceptado").length,tone:"violet"},{label:"Pendientes",value:pendientes,tone:"amber"},{label:"Cancelados",value:cancelados,tone:"rose"}]} />
          </div>

          <BentoPanel title="Últimos viajes" subtitle="Historial reciente"><TripActivity trips={ultimosViajes} showAssignments /></BentoPanel>
        </>
      )}
    </section>
  );
}

export default DashboardOperatorPage;
