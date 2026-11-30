import PaginacionTabla from "../components/PaginacionTabla";
import useTablaPaginada from "../hooks/useTablaPaginada";
import DashboardAction from "../components/DashboardAction";
import AnalyticsLoading from "../components/analytics/AnalyticsLoading";
import BentoPanel from "../components/analytics/BentoPanel";
import ProgressPanel from "../components/analytics/ProgressPanel";
import MetricCard from "../components/MetricCard";
import StatusBadge from "../components/StatusBadge";
import FormMessage from "../components/FormMessage";
import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import {
  FaClipboardList,
  FaExclamationTriangle,
  FaTruck,
  FaUsers,
  FaHome,
} from "react-icons/fa";
import DashboardBarChart from "../components/dashboard/DashboardBarChart";
import NotificationPromptCard from "../components/NotificationPromptCard";
import "./DashboardAdminPage.css";
import { fetchConToken } from "../utils/fetchConToken";
import { buildWeeklyActivityFromValues } from "../utils/activityChart";

function DashboardAdminPage({ title = "Panel de administrador", request = fetchConToken }) {
  const { usuario } = useAuth();
  const [resumenDashboard, setResumenDashboard] = useState(null);
  const [usuariosPendientes, setUsuariosPendientes] = useState([]);
  const [cargandoResumen, setCargandoResumen] = useState(true);
  const [errorResumen, setErrorResumen] = useState("");
  const [mensajeUsuarios, setMensajeUsuarios] = useState("");

  const cargarResumenDashboard = useCallback(async (mostrarCarga = true) => {
    try {
      if (mostrarCarga) {
        setCargandoResumen(true);
        setErrorResumen("");
      }

      const resultado = await request(
        `${import.meta.env.VITE_API_URL || "http://localhost:5000"}/api/admin/dashboard/resumen`,
        {
          method: "GET",
        }
      );

      if (!resultado) return;

      const { respuesta, data } = resultado;

      if (!respuesta.ok) {
        throw new Error(
          data.mensaje || data.msg || "Error al cargar el resumen del dashboard"
        );
      }

      setResumenDashboard(data);
      setUsuariosPendientes(data.usuarios_pendientes || []);
    } catch (error) {
      if (mostrarCarga) {
        setErrorResumen(error.message);
        setResumenDashboard(null);
        setUsuariosPendientes([]);
      }
    } finally {
      if (mostrarCarga) setCargandoResumen(false);
    }
  }, [request]);

  const activarUsuario = async (idUsuario) => {
    try {
      setMensajeUsuarios("");
      setErrorResumen("");

      const resultado = await request(
        `${import.meta.env.VITE_API_URL || "http://localhost:5000"}/api/admin/usuarios/${idUsuario}/activar`,
        {
          method: "PUT",
        }
      );

      if (!resultado) return;

      const { respuesta, data } = resultado;

      if (!respuesta.ok) {
        throw new Error(
          data.mensaje || data.msg || "Error al activar usuario"
        );
      }

      setMensajeUsuarios(data.mensaje || "Usuario activado correctamente");

      setUsuariosPendientes((usuariosActuales) =>
        usuariosActuales.filter((usuario) => usuario.id_usuario !== idUsuario)
      );

      setResumenDashboard((resumenActual) => {
        if (!resumenActual) return resumenActual;

        return {
          ...resumenActual,
          usuarios_activos: resumenActual.usuarios_activos + 1,
        };
      });
    } catch (error) {
      setErrorResumen(error.message);
    }
  };

  useEffect(() => {
    const inicio = window.setTimeout(cargarResumenDashboard, 0);
    const intervalo = window.setInterval(() => {
      if (!document.hidden) cargarResumenDashboard(false);
    }, 60000);
    const alVolver = () => {
      if (!document.hidden) cargarResumenDashboard(false);
    };
    document.addEventListener("visibilitychange", alVolver);

    return () => {
      window.clearTimeout(inicio);
      window.clearInterval(intervalo);
      document.removeEventListener("visibilitychange", alVolver);
    };
  }, [cargarResumenDashboard]);

  const getAdminStats = () => {
    const resumen = resumenDashboard || {};

    return [
      {
        label: "Usuarios activos",
        value: resumen.usuarios_activos ?? 0,
        detail: `${usuariosPendientes.length} pendientes por activar`,
        icon: <FaUsers />,
        tone: "violet",
      },
      {
        label: "Camiones registrados",
        value: resumen.camiones_registrados ?? 0,
        detail: `${resumen.camiones_disponibles ?? 0} disponibles`,
        icon: <FaTruck />,
        tone: "blue",
      },
      {
        label: "Reportes abiertos",
        value: resumen.reportes_abiertos ?? 0,
        detail: `${resumen.reportes_prioridad_alta ?? 0} con prioridad alta`,
        icon: <FaExclamationTriangle />,
        tone: "warning",
      },
      {
        label: "Viajes del día",
        value: resumen.viajes_del_dia ?? 0,
        detail: `${resumen.viajes_en_curso ?? 0} en curso`,
        icon: <FaClipboardList />,
        tone: "info",
      },
    ];
  };

  const getEstadoGeneral = () => {
    return (
      resumenDashboard?.estado_general || {
        flota_disponible: 0,
        reportes_resueltos: 0,
        viajes_finalizados: 0,
      }
    );
  };

  const getActividadOperativa = () => {
    const actividad = resumenDashboard?.actividad_operativa || [
      0, 0, 0, 0, 0, 0, 0,
    ];

    return buildWeeklyActivityFromValues(actividad);
  };

  const estadoGeneral = getEstadoGeneral();

  const tabla = useTablaPaginada(usuariosPendientes, { id: "id_usuario", filtros: [] });

  return (
    <section className="admin-dashboard analytics-page">
      <div className="admin-dashboard__heading trukly-page-heading">
        <div>
          <span>Administración</span>
          <p className="dashboard-welcome">Bienvenido, {usuario?.nombre || usuario?.username || "administrador"}</p>
          <h1>{title}</h1>
        </div>

        <div className="dashboard-heading-actions">
          <DashboardAction action="create" variant="primary" as={Link} to="/dashboardAdmin/usuarios" className="admin-dashboard__action">
            Nuevo usuario
          </DashboardAction>
          <div className="dashboard-heading-icon" aria-hidden="true">
            <FaHome />
          </div>
        </div>
      </div>

      {cargandoResumen ? (
        <AnalyticsLoading />
      ) : errorResumen ? (
        <FormMessage variant="error">{errorResumen}</FormMessage>
      ) : (
        <>
          <div className="admin-small-boxes">
            {getAdminStats().map((stat) => (
              <MetricCard key={stat.label} label={stat.label} value={stat.value} detail={stat.detail} icon={stat.icon} tone={stat.tone} />
            ))}
          </div>

          <NotificationPromptCard
            to="/dashboardAdmin/notificaciones"
            tone="admin"
          />

          <div className="analytics-bento">
            <BentoPanel title="Actividad operativa" subtitle="Movimientos de los últimos 7 días"><DashboardBarChart data={getActividadOperativa()} /></BentoPanel>

            <ProgressPanel title="Estado general" subtitle="Indicadores de la operación" items={[{label:"Flota disponible",value:estadoGeneral.flota_disponible,tone:"blue"},{label:"Reportes resueltos",value:estadoGeneral.reportes_resueltos,tone:"teal"},{label:"Viajes finalizados",value:estadoGeneral.viajes_finalizados,tone:"violet"}]} />
          </div>

          <article className="admin-card">
            <div className="admin-card__header">
              <h2>Usuarios pendientes</h2>
              <span>Choferes por activar</span>
            </div>

            {mensajeUsuarios && (
              <FormMessage variant="success">
                {mensajeUsuarios}
              </FormMessage>
            )}

            {usuariosPendientes.length === 0 ? (
              <p className="admin-message">No hay usuarios pendientes.</p>
            ) : (
              <div tabIndex={0} role="region" aria-label="Desplazar tabla: Usuarios pendientes" className="admin-table-wrap trukly-table-scroll">
                <table aria-label="Usuarios pendientes" className="admin-table trukly-data-table">
                  <thead>
                    <tr>
                      <th scope="col">Usuario</th>
                      <th scope="col">Nombre</th>
                      <th scope="col">Apellido</th>
                      <th scope="col">Licencia</th>
                      <th scope="col">Estado</th>
                      <th scope="col">Acción</th>
                    </tr>
                  </thead>

                  <tbody>
                    {tabla.filas.map((usuario) => (
                      <tr key={usuario.id_usuario}>
                        <td>{usuario.username}</td>
                        <td>{usuario.nombre}</td>
                        <td>{usuario.apellido}</td>
                        <td>{usuario.licencia || "-"}</td>
                        <td>
                          <StatusBadge state={usuario.estado} />
                        </td>
                        <td className="trukly-cell--actions">
                          <DashboardAction action="activate" variant="success" compact
                            type="button"
                            className="admin-table__action"
                            onClick={() => activarUsuario(usuario.id_usuario)}
                          >
                            Activar
                          </DashboardAction>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            {!(cargandoResumen || errorResumen) && <PaginacionTabla tabla={tabla} nombre="usuarios pendientes" />}
          </article>
        </>
      )}
    </section>
  );
}

export default DashboardAdminPage;
