import FormMessage from "../components/FormMessage";
import { regresoReal } from "../utils/regresoReal";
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

function DashboardTruckerPage({ title = "Panel del chofer" }) {
  const { usuario } = useAuth();
  const [viajes, setViajes] = useState([]);
  const [cargandoViajes, setCargandoViajes] = useState(true);
  const [errorViajes, setErrorViajes] = useState("");

  useEffect(() => {
    const controlador = new AbortController();
    fetchConToken(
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
  }, []);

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

  const pct = (n) =>
    totalViajes === 0 ? 0 : Math.round((n / totalViajes) * 100);

  const getChoferStats = () => [
    {
      label: "Viajes totales",
      value: totalViajes,
      detail: `${viajesPendientes + viajesAceptados} pendientes por iniciar`,
      icon: <FaTruck />,
      tone: "danger",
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
      tone: "warning",
    },
    {
      label: "Aceptados",
      value: viajesAceptados,
      detail: "Pendientes de salida",
      icon: <FaCheckCircle />,
      tone: "info",
    },
    {
      label: "Finalizados",
      value: viajesFinalizados,
      detail: `${viajesCancelados} cancelados`,
      icon: <FaCheckCircle />,
      tone: "dark",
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
    <section className="admin-dashboard admin-dashboard--chofer">
      <div className="admin-dashboard__heading">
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
        <p className="admin-message">Cargando tu información...</p>
      ) : errorViajes ? (
        <FormMessage variant="error">{errorViajes}</FormMessage>
      ) : (
        <>
          <div className="admin-small-boxes">
            {getChoferStats().map((stat) => (
              <article
                className={`admin-small-box admin-small-box--${stat.tone}`}
                key={stat.label}
              >
                <strong>{stat.value}</strong>
                <span>{stat.label}</span>
                <p>{stat.detail}</p>
                <div className="admin-small-box__icon">{stat.icon}</div>
              </article>
            ))}
          </div>

          <div className="admin-dashboard__grid">
            <article className="admin-card admin-card--chart">
              <div className="admin-card__header">
                <h2>Actividad de viajes</h2>
                <span>Últimos 7 días</span>
              </div>
              <DashboardBarChart data={actividadViajes} />
            </article>

            <article className="admin-card">
              <div className="admin-card__header">
                <h2>Estado de mis viajes</h2>
                <span>Métricas personales</span>
              </div>
              <div className="admin-progress-list">
                <div>
                  <span>Finalizados</span>
                  <strong>{pct(viajesFinalizados)}%</strong>
                  <div>
                    <i style={{ width: `${pct(viajesFinalizados)}%` }} />
                  </div>
                </div>
                <div>
                  <span>En curso</span>
                  <strong>{pct(viajesActivos)}%</strong>
                  <div>
                    <i style={{ width: `${pct(viajesActivos)}%` }} />
                  </div>
                </div>
                <div>
                  <span>Aceptados · Pendientes de salida</span>
                  <strong>{pct(viajesAceptados)}%</strong>
                  <div>
                    <i style={{ width: `${pct(viajesAceptados)}%` }} />
                  </div>
                </div>
                <div>
                  <span>Pendientes de aceptación</span>
                  <strong>{pct(viajesPendientes)}%</strong>
                  <div>
                    <i style={{ width: `${pct(viajesPendientes)}%` }} />
                  </div>
                </div>
                <div>
                  <span>Cancelados</span>
                  <strong>{pct(viajesCancelados)}%</strong>
                  <div>
                    <i style={{ width: `${pct(viajesCancelados)}%` }} />
                  </div>
                </div>
              </div>
            </article>
          </div>

          <article className="admin-card">
            <div className="admin-card__header">
              <h2>Últimos viajes asignados</h2>
              <span>Historial reciente</span>
            </div>

            {ultimosViajes.length === 0 ? (
              <p className="admin-message">No tenés viajes asignados.</p>
            ) : (
              <div className="admin-table-wrap">
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>Origen</th>
                      <th>Destino</th>
                      <th>Fecha salida</th>
                      <th>Llegada estimada</th><th>Regreso real (QR)</th>
                      <th>Estado</th>
                    </tr>
                  </thead>
                  <tbody>
                    {ultimosViajes.map((viaje) => (
                      <tr key={viaje.id_viaje}>
                        <td>{viaje.origen}</td>
                        <td>{viaje.destino}</td>
                        <td>{viaje.fecha_salida}</td>
                        <td>{viaje.fecha_llegada || "Sin estimación"}</td><td>{regresoReal(viaje)}</td>
                        <td>
                          <span
                            className={`admin-badge admin-badge--${
                              viaje.estado === "finalizado"
                                ? "ok"
                                : viaje.estado === "en curso"
                                  ? "info"
                                  : viaje.estado === "cancelado"
                                    ? "danger"
                                    : "warn"
                            }`}
                          >
                            {viaje.estado}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </article>
        </>
      )}
    </section>
  );
}

export default DashboardTruckerPage;
