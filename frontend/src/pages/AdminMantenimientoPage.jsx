import PaginacionTabla from "../components/PaginacionTabla";
import useTablaPaginada from "../hooks/useTablaPaginada";
import MetricCard from "../components/MetricCard";
import StatusBadge from "../components/StatusBadge";
import FormMessage from "../components/FormMessage";
import { useEffect, useState } from "react";
import {
  FaTools,
  FaExclamationTriangle,
  FaClock,
  FaCheckCircle,
  FaTruck,
  FaUserCog,
} from "react-icons/fa";
import { fetchConToken } from "../utils/fetchConToken";
import { formatearHorarioReporte } from "../utils/fechaOperativa";
import "./AdminMantenimientoPage.css";

function AdminMantenimientoPage() {
  const [reportes, setReportes] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");

  const cargarReportes = async () => {
    try {
      setCargando(true);
      setError("");

      const resultado = await fetchConToken(
        `${import.meta.env.VITE_API_URL || "http://localhost:5000"}/api/reportes`,
        { method: "GET" }
      );

      if (!resultado) return;

      const { respuesta, data } = resultado;

      if (!respuesta.ok) {
        throw new Error(data.mensaje || data.msg || "Error al cargar mantenimiento");
      }

      setReportes(data.reportes || []);
    } catch (error) {
      setError(error.message);
      setReportes([]);
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => {
    const tarea = window.setTimeout(cargarReportes, 0);
    return () => window.clearTimeout(tarea);
  }, []);

  const reportesPendientes = reportes.filter(
    (reporte) => reporte.estado === "pendiente"
  );

  const reportesEnRevision = reportes.filter(
    (reporte) => reporte.estado === "en revision"
  );

  const reportesResueltos = reportes.filter(
    (reporte) => reporte.estado === "resuelto"
  );

  const reportesActivos = reportes.filter(
    (reporte) => reporte.estado !== "resuelto" && reporte.estado !== "cancelado"
  );

  const tabla = useTablaPaginada(reportesActivos, { id: "id_reporte", filtros: [], fecha: "fecha_hora" });

  return (
    <section className="mantenimiento-page">
      <div className="mantenimiento-page__heading trukly-page-heading">
        <div>
          <span>Administración</span>
          <h1>Mantenimiento</h1>
          <p>
            Supervisá las fallas activas, los camiones afectados y el estado de atención.
          </p>
        </div>

        <div className="mantenimiento-page__icon">
          <FaTools />
        </div>
      </div>

      {cargando ? (
        <p className="admin-message">Cargando mantenimiento...</p>
      ) : error ? (
        <FormMessage variant="error">{error}</FormMessage>
      ) : (
        <>
          <div className="mantenimiento-stats">
            <MetricCard label="Pendientes" value={reportesPendientes.length} detail="Fallas sin resolver" icon={<FaExclamationTriangle />} tone="amber" />

            <MetricCard label="En revisión" value={reportesEnRevision.length} detail="Casos en seguimiento" icon={<FaClock />} tone="cyan" />

            <MetricCard label="Resueltos" value={reportesResueltos.length} detail="Fallas cerradas" icon={<FaCheckCircle />} tone="slate" />
          </div>

          <article className="mantenimiento-card">
            <div className="mantenimiento-card__header">
              <div>
                <h2>Fallas activas</h2>
                <span>Reportes pendientes o en revisión</span>
              </div>
            </div>

            {reportesActivos.length === 0 ? (
              <p className="admin-message">No hay fallas activas.</p>
            ) : (
              <>
                <div tabIndex={0} role="region" aria-label="Desplazar tabla: Reportes de mantenimiento" className="mantenimiento-table-wrap trukly-table-scroll">
                  <table aria-label="Reportes de mantenimiento" className="mantenimiento-table trukly-data-table">
                    <thead>
                      <tr>
                        <th scope="col">Reporte</th>
                        <th scope="col">Fecha</th>
                        <th scope="col">Camión</th>
                        <th scope="col">Chofer</th>
                        <th scope="col">Mecánico</th>
                        <th scope="col">Estado</th>
                        <th scope="col">Descripción</th>
                      </tr>
                    </thead>

                    <tbody>
                      {tabla.filas.map((reporte) => (
                        <tr key={reporte.id_reporte}>
                          <td>#{reporte.id_reporte}</td>
                          <td className="trukly-cell--date">{formatearHorarioReporte(reporte.fecha_hora, true)}</td>
                          <td>
                            <span className="mantenimiento-inline">
                              <FaTruck />
                              {reporte.camion_nombre || "Camión sin datos"}
                            </span>
                          </td>
                          <td>{reporte.chofer_nombre || "Chofer sin datos"}</td>
                          <td>
                            <span className="mantenimiento-inline">
                              <FaUserCog />
                              {reporte.Mecanico_Usuario_idUsuario
                                ? reporte.mecanico_nombre || "Mecánico sin datos"
                                : "Sin asignar"}
                            </span>
                          </td>
                          <td>
                            <StatusBadge state={reporte.estado} />
                          </td>
                          <td className="trukly-cell--description">{reporte.descripcion}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="mantenimiento-cards-mobile">
                  {tabla.filas.map((reporte) => (
                    <article
                      key={reporte.id_reporte}
                      className="mantenimiento-card-mobile"
                    >
                      <div className="mantenimiento-card-mobile__top">
                        <div>
                          <strong>Reporte #{reporte.id_reporte}</strong>
                          <span>{formatearHorarioReporte(reporte.fecha_hora, true)}</span>
                        </div>

                        <StatusBadge state={reporte.estado} />
                      </div>

                      <p>{reporte.descripcion}</p>

                      <div className="mantenimiento-card-mobile__grid">
                        <div>
                          <span>Camión</span>
                          <strong>{reporte.camion_nombre || "Camión sin datos"}</strong>
                        </div>

                        <div>
                          <span>Chofer</span>
                          <strong>{reporte.chofer_nombre || "Chofer sin datos"}</strong>
                        </div>

                        <div>
                          <span>Mecánico</span>
                          <strong>
                            {reporte.Mecanico_Usuario_idUsuario
                              ? reporte.mecanico_nombre || "Mecánico sin datos"
                              : "Sin asignar"}
                          </strong>
                        </div>
                      </div>
                    </article>
                  ))}
                </div>
              </>
            )}
            <PaginacionTabla tabla={tabla} nombre="reportes activos" />
          </article>
        </>
      )}
    </section>
  );
}

export default AdminMantenimientoPage;
