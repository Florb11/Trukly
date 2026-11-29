import AnalyticsLoading from "../components/analytics/AnalyticsLoading";
import BentoPanel from "../components/analytics/BentoPanel";
import DistributionPanel from "../components/analytics/DistributionPanel";
import TripActivity from "../components/analytics/TripActivity";
import MetricCard from "../components/MetricCard";
import FormMessage from "../components/FormMessage";
import { useEffect, useState } from "react";
import {
  FaClipboardList,
  FaCheckCircle,
  FaClock,
  FaTruck,
} from "react-icons/fa";
import { useAuth } from "../context/AuthContext";
import DashboardBarChart from "../components/dashboard/DashboardBarChart";
import "./DashboardTruckerPage.css";
import { fetchConToken } from "../utils/fetchConToken";
import { buildWeeklyActivityFromItems } from "../utils/activityChart";

function DashboardTruckerPage({ title = "Panel del chofer", request = fetchConToken }) {
  const { usuario } = useAuth();
  const [viajes, setViajes] = useState([]);
  const [cargandoViajes, setCargandoViajes] = useState(true);
  const [errorViajes, setErrorViajes] = useState("");

  useEffect(() => {
    const controlador = new AbortController();
    request(
      `${import.meta.env.VITE_API_URL || "http://localhost:5000"}/api/choferes/mis-viajes`,
      { method: "GET", signal: controlador.signal },
    ).then((resultado) => {
      if (!resultado || controlador.signal.aborted) return;
      const { respuesta, data } = resultado;
      if (!respuesta.ok) throw new Error(data.mensaje || data.msg || "Error al cargar viajes");
      setViajes(Array.isArray(data) ? data : []);
    }).catch((error) => {
      if (controlador.signal.aborted) return;
      setErrorViajes(error.message);
      setViajes([]);
    }).finally(() => {
      if (!controlador.signal.aborted) setCargandoViajes(false);
    });
    return () => controlador.abort();
  }, [request]);

  const totalViajes = viajes.length;
  const viajesActivos = viajes.filter(
    (v) => v.estado?.toLowerCase() === "en curso",
  ).length;
  const viajesPendientes = viajes.filter(
    (v) => v.estado?.toLowerCase() === "pendiente",
  ).length;
  const viajesAceptados = viajes.filter(
    (v) => v.estado?.toLowerCase() === "aceptado",
  ).length;
  const viajesFinalizados = viajes.filter(
    (v) => v.estado?.toLowerCase() === "finalizado",
  ).length;
  const viajesCancelados = viajes.filter(
    (v) => v.estado?.toLowerCase() === "cancelado",
  ).length;


  const getChoferStats = () => [
    {
      label: "Viajes totales",
      value: totalViajes,
      detail: `${viajesPendientes + viajesAceptados} pendientes por iniciar`,
      icon: <FaTruck />,
      tone: "violet",
    },
    {
      label: "En curso",
      value: viajesActivos,
      detail: "Actualmente en ruta",
      icon: <FaClipboardList />,
      tone: "info",
    },
    {
      label: "Pendientes",
      value: viajesPendientes,
      detail: "Esperando aceptación",
      icon: <FaClock />,
      tone: "amber",
    },
    {
      label: "Aceptados",
      value: viajesAceptados,
      detail: "Pendientes de salida",
      icon: <FaCheckCircle />,
      tone: "teal",
    },
    {
      label: "Finalizados",
      value: viajesFinalizados,
      detail: `${viajesCancelados} cancelados`,
      icon: <FaCheckCircle />,
      tone: "slate",
    },
  ];

  const actividadViajes = buildWeeklyActivityFromItems(
    viajes,
    (viaje) => viaje.fecha_salida,
  );

  const ultimosViajes = [...viajes]
    .sort((a, b) => new Date(b.fecha_salida) - new Date(a.fecha_salida))
    .slice(0, 5);

  return (
    <section className="admin-dashboard admin-dashboard--chofer analytics-page">
      <div className="admin-dashboard__heading trukly-page-heading">
        <div>
          <span>Dashboard</span>
          <p className="dashboard-welcome">Bienvenido, {usuario?.nombre || usuario?.username || "chofer"}</p>
          <h1>{title}</h1>
        </div>
        <div className="dashboard-heading-icon" aria-hidden="true">
          <FaTruck />
        </div>
      </div>

      {cargandoViajes ? (
        <AnalyticsLoading />
      ) : errorViajes ? (
        <FormMessage variant="error">{errorViajes}</FormMessage>
      ) : (
        <>
          <div className="admin-small-boxes">
            {getChoferStats().map((stat) => (
              <MetricCard key={stat.label} label={stat.label} value={stat.value} detail={stat.detail} icon={stat.icon} tone={stat.tone} />
            ))}
          </div>

          <div className="analytics-bento">
            <BentoPanel title="Actividad de viajes" subtitle="Salidas de los últimos 7 días"><DashboardBarChart data={actividadViajes} /></BentoPanel>

            <DistributionPanel title="Estado de mis viajes" subtitle="Tu actividad general" totalLabel="viajes" items={[{label:"Finalizados",value:viajesFinalizados,tone:"teal"},{label:"En curso",value:viajesActivos,tone:"blue"},{label:"Aceptados",value:viajesAceptados,tone:"violet"},{label:"Pendientes",value:viajesPendientes,tone:"amber"},{label:"Cancelados",value:viajesCancelados,tone:"rose"}]} />
          </div>

          <BentoPanel title="Últimos viajes asignados" subtitle="Historial reciente"><TripActivity trips={ultimosViajes} /></BentoPanel>
        </>
      )}
    </section>
  );
}

export default DashboardTruckerPage;
