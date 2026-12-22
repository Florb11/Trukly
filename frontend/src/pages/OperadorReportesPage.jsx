import PaginacionTabla from "../components/PaginacionTabla";
import useTablaPaginada from "../hooks/useTablaPaginada";
import DashboardAction from "../components/DashboardAction";
import StatusBadge from "../components/StatusBadge";
import FormMessage from "../components/FormMessage";
import { useEffect, useState } from "react";
import { FaClipboardList } from "react-icons/fa";
import { fetchConToken } from "../utils/fetchConToken";
import { formatearHorarioReporte } from "../utils/fechaOperativa";
import DetalleReporteOperadorModal from "../components/DetalleReporteOperadorModal";
import GestionarReporteModal from "../components/GestionarReporteModal";
import "./OperadorReportesPage.css";

function OperadorReportesPage() {
  const [reportes, setReportes] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");
  const [busqueda, setBusqueda] = useState("");
  const [filtroEstado, setFiltroEstado] = useState("todos");
  const [reporteDetalle, setReporteDetalle] = useState(null);
  const [reporteGestionar, setReporteGestionar] = useState(null);

  const cargarReportes = async () => {
    try {
      setCargando(true);
      setError("");
      const resultado = await fetchConToken(`${import.meta.env.VITE_API_URL || "http://localhost:5000"}/api/reportes`, { method: "GET" });
      if (!resultado) return;
      const { respuesta, data } = resultado;
      if (!respuesta.ok) throw new Error(data.mensaje || "Error al cargar reportes");
      setReportes(data.reportes || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => {
    const tarea = window.setTimeout(cargarReportes, 0);
    return () => window.clearTimeout(tarea);
  }, []);

  const reportesFiltrados = reportes.filter((r) => {
    const texto = busqueda.trim().toLowerCase();
    const coincideEstado = filtroEstado === "todos" || r.estado === filtroEstado;
    if (!texto) return coincideEstado;
    const coincideTexto =
      r.id_reporte?.toString().includes(texto) ||
      r.descripcion?.toLowerCase().includes(texto) ||
      r.Camion_id_camion?.toString().includes(texto) ||
      r.camion_nombre?.toLowerCase().includes(texto) ||
      r.chofer_nombre?.toLowerCase().includes(texto) ||
      r.mecanico_nombre?.toLowerCase().includes(texto) ||
      r.Chofer_Usuario_idUsuario?.toString().includes(texto);
    return coincideTexto && coincideEstado;
  });

  const tabla = useTablaPaginada(reportesFiltrados, { id: "id_reporte", filtros: [busqueda, filtroEstado], fecha: "fecha_hora" });

  return (
    <section className="op-reportes-page">
      <div className="op-reportes-heading trukly-page-heading">
        <div>
          <span>Operador logístico</span>
          <h1>Reportes de falla</h1>
        </div>
        <div className="dashboard-heading-icon" aria-hidden="true"><FaClipboardList /></div>
      </div>

      <article className="op-reportes-card">
        <div className="op-reportes-card__header">
          <div>
            <h2>Reportes registrados</h2>
            <span>Asigná mecánicos y gestioná el estado de las fallas</span>
          </div>
        </div>

        <div className="op-reportes-filtros">
          <div className="op-reportes-filtro-busqueda">
            <label htmlFor="busquedaReporte">Buscar reporte</label>
            <input
              type="text"
              id="busquedaReporte"
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              placeholder="Buscar por ID, descripción, camión o chofer..."
            />
          </div>
          <div className="op-reportes-filtro-select">
            <label htmlFor="filtroEstado">Estado</label>
            <select
              id="filtroEstado"
              value={filtroEstado}
              onChange={(e) => setFiltroEstado(e.target.value)}
            >
              <option value="todos">Todos</option>
              <option value="pendiente">Pendiente</option>
              <option value="en revision">En revisión</option>
              <option value="resuelto">Resuelto</option>
              <option value="cancelado">Cancelado</option>
            </select>
          </div>
        </div>

        {cargando ? (
          <p className="op-reportes-feedback">Cargando reportes...</p>
        ) : error ? (
          <FormMessage variant="error">{error}</FormMessage>
        ) : reportes.length === 0 ? (
          <p className="op-reportes-feedback">No hay reportes registrados.</p>
        ) : reportesFiltrados.length === 0 ? (
          <p className="op-reportes-feedback">No se encontraron reportes con esos filtros.</p>
        ) : (
          <div tabIndex={0} role="region" aria-label="Desplazar tabla: Reportes de la operación" className="op-reportes-table-wrap trukly-table-scroll">
            <table aria-label="Reportes de la operación" className="op-reportes-table trukly-data-table">
              <thead>
                <tr>
                  <th scope="col">ID</th>
                  <th scope="col">Fecha</th>
                  <th scope="col">Descripción</th>
                  <th scope="col">Estado</th>
                  <th scope="col">Camión</th>
                  <th scope="col">Chofer</th>
                  <th scope="col">Mecánico</th>
                  <th scope="col">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {tabla.filas.map((reporte) => (
                  <tr key={reporte.id_reporte}>
                    <td>{reporte.id_reporte}</td>
                    <td className="trukly-cell--date">{formatearHorarioReporte(reporte.fecha_hora, true)}</td>
                    <td className="op-reportes-table__desc trukly-cell--description">{reporte.descripcion}</td>
                    <td><StatusBadge state={reporte.estado} /></td>
                    <td>{reporte.camion_nombre || "Camión sin datos"}</td>
                    <td>{reporte.chofer_nombre || "Chofer sin datos"}</td>
                    <td>{reporte.Mecanico_Usuario_idUsuario ? reporte.mecanico_nombre || "Mecánico sin datos" : "Sin asignar"}</td>
                    <td className="trukly-cell--actions">
                      <div className="op-reportes-actions">
                        <DashboardAction action="view" variant="secondary" compact
                          type="button"
                          className="op-btn-reporte op-btn-reporte--detalle"
                          onClick={() => setReporteDetalle(reporte)}
                        >
                          Ver detalle
                        </DashboardAction>
                        <DashboardAction action="manage" variant="primary" compact
                          type="button"
                          className="op-btn-reporte op-btn-reporte--gestionar" disabled={["cancelado", "resuelto"].includes(reporte.estado)}
                          onClick={() => setReporteGestionar(reporte)}
                        >
                          Gestionar
                        </DashboardAction>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {!(cargando || error) && <PaginacionTabla tabla={tabla} nombre="reportes" />}
      </article>

      {reporteDetalle && (
        <DetalleReporteOperadorModal
          reporte={reporteDetalle}
          onClose={() => setReporteDetalle(null)}
        />
      )}

      {reporteGestionar && (
        <GestionarReporteModal
          reporte={reporteGestionar}
          onClose={() => setReporteGestionar(null)}
          onActualizado={() => { cargarReportes(); setReporteGestionar(null); }}
        />
      )}
    </section>
  );
}

export default OperadorReportesPage;
