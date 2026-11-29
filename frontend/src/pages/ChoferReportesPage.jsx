import DashboardAction from "../components/DashboardAction";
import StatusBadge from "../components/StatusBadge";
import FormMessage from "../components/FormMessage";
import { estadoReporte } from "../utils/estadoReporte";
import { useState, useEffect } from "react";
import { FaClipboardList } from "react-icons/fa";
import NuevoReporteModal from "../components/NuevoReporteModal";
import DetalleReporteModal from "../components/DetalleReporteModal";
import "./ChoferReportesPage.css";
import { fetchConToken } from "../utils/fetchConToken";

function ChoferReportesPage() {
  // 2. Inicializamos con un array vacío [] para evitar que el .filter() rompa la pantalla
  const [reportes, setReportes] = useState([]);
  const [reporteDetalle, setReporteDetalle] = useState(null);
  const [mostrarModalNuevo, setMostrarModalNuevo] = useState(false);
  const [mensajeReportes, setMensajeReportes] = useState("");
  const [busqueda, setBusqueda] = useState("");
  const [filtroEstado, setFiltroEstado] = useState("todos");

  const cargarReportes = async () => {
    try {
      const resultado = await fetchConToken(
        `${import.meta.env.VITE_API_URL || "http://localhost:5000"}/api/choferes/mis-reportes`,
        { method: "GET" },
      );
      if (!resultado) return;
      const { respuesta, data } = resultado;
      if (!respuesta.ok)
        throw new Error(data.mensaje || "Error al obtener los reportes");
      setReportes(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error("Error cargando reportes:", error);
    }
  };

  useEffect(() => {
    const tarea = window.setTimeout(cargarReportes, 0);
    return () => window.clearTimeout(tarea);
  }, []);

  const abrirDetalle = (reporte) => {
    setReporteDetalle(reporte);
    setMensajeReportes("");
  };

  const cerrarDetalle = () => {
    setReporteDetalle(null);
  };

  const abrirNuevoReporte = () => {
    setMostrarModalNuevo(true);
    setMensajeReportes("");
  };

  const cerrarNuevoReporte = () => {
    setMostrarModalNuevo(false);
  };

  const confirmarNuevoReporte = () => {
    setMensajeReportes("Reporte creado correctamente.");
    cerrarNuevoReporte();
    cargarReportes();
  };

  const reportesFiltrados = reportes.filter((r) => {
    const texto = busqueda.toLowerCase();
    const coincideTexto =
      r.id_reporte?.toString().includes(texto) ||
      r.descripcion?.toLowerCase().includes(texto) ||
      r.estado?.toLowerCase().includes(texto) ||
      r.Camion_id_camion?.toString().includes(texto);

    const coincideEstado =
      filtroEstado === "todos" || estadoReporte(r.estado).valor === filtroEstado;

    return coincideTexto && coincideEstado;
  });

  const getEstadoLabel = (estado) => estadoReporte(estado).label;

  const renderAcciones = (reporte) => (
    <div className="acciones-group">
      <DashboardAction action="view" variant="secondary" compact
        type="button"
        className="btn-accion btn-accion--detalle"
        onClick={() => abrirDetalle(reporte)}
      >
        Ver detalle
      </DashboardAction>
    </div>
  );

  return (
    <section className="reportes-page">
      <div className="reportes-page__heading trukly-page-heading">
        <div className="reportes-page__heading-text">
          <span>Chofer</span>
          <h1>Mis reportes de falla</h1>
        </div>

        <div className="reportes-page__heading-actions">
          <DashboardAction action="create" variant="primary"
            type="button"
            className="btn-nuevo-reporte"
            onClick={abrirNuevoReporte}
          >
            Nuevo reporte
          </DashboardAction>
          <div className="dashboard-heading-icon" aria-hidden="true">
            <FaClipboardList />
          </div>
        </div>
      </div>

      <article className="reportes-card">
        <div className="reportes-card__header">
          <h2>Reportes enviados</h2>
          <span>Seguí el estado de tus reportes de falla</span>
        </div>

        <div className="reportes-filtros">
          <div className="reportes-filtro-busqueda">
            <label htmlFor="busqueda">Buscar reporte</label>
            <input
              type="text"
              id="busqueda"
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              placeholder="Buscar por ID, descripción, camión..."
            />
          </div>

          <div className="reportes-filtro-select">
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

        {mensajeReportes && (
          <FormMessage variant="success">
            {mensajeReportes}
          </FormMessage>
        )}

        {reportes.length === 0 ? (
          <FormMessage variant="info" title="Sin reportes" announce={false}>
            No tenés reportes registrados.
          </FormMessage>
        ) : reportesFiltrados.length === 0 ? (
          <FormMessage variant="info" title="Sin coincidencias" announce={false}>
            No se encontraron reportes con esos filtros.
          </FormMessage>
        ) : (
          <>
            <div tabIndex={0} role="region" aria-label="Desplazar tabla: Mis reportes de falla" className="reportes-table-wrap trukly-table-scroll">
              <table aria-label="Mis reportes de falla" className="reportes-table trukly-data-table">
                <thead>
                  <tr>
                    <th scope="col">ID</th>
                    <th scope="col">Fecha y hora</th>
                    <th scope="col">Camión</th>
                    <th scope="col">Descripción</th>
                    <th scope="col">Estado</th>
                    <th scope="col">Fecha resolución</th>
                    <th scope="col">Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {reportesFiltrados.map((reporte) => (
                    <tr key={reporte.id_reporte}>
                      <td>{reporte.id_reporte}</td>
                      <td className="trukly-cell--date">{reporte.fecha_hora}</td>
                      <td>Camión {reporte.Camion_id_camion}</td>
                      <td className="reportes-table__descripcion trukly-cell--description">
                        {reporte.descripcion}
                      </td>
                      <td>
                        <StatusBadge state={reporte.estado}>
                          {getEstadoLabel(reporte.estado)}
                        </StatusBadge>
                      </td>
                      <td className="trukly-cell--date">{reporte.fecha_resolucion || "-"}</td>
                      <td className="reportes-table__acciones trukly-cell--actions">
                        {renderAcciones(reporte)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="reportes-cards-mobile">
              {reportesFiltrados.map((reporte) => (
                <div key={reporte.id_reporte} className="reporte-card-mobile">
                  <div className="reporte-card-mobile__header">
                    <div>
                      <p className="reporte-card-mobile__titulo">
                        Reporte #{reporte.id_reporte}
                      </p>
                      <p className="reporte-card-mobile__fecha">
                        {reporte.fecha_hora}
                      </p>
                    </div>
                    <StatusBadge state={reporte.estado}>
                      {getEstadoLabel(reporte.estado)}
                    </StatusBadge>
                  </div>

                  <div className="reporte-card-mobile__body">
                    <div className="reporte-card-mobile__field">
                      <span>Camión</span>
                      <p>#{reporte.Camion_id_camion}</p>
                    </div>
                    <div className="reporte-card-mobile__field">
                      <span>Resolución</span>
                      <p>{reporte.fecha_resolucion || "-"}</p>
                    </div>
                    <div className="reporte-card-mobile__field reporte-card-mobile__field--full">
                      <span>Descripción</span>
                      <p>{reporte.descripcion}</p>
                    </div>
                  </div>

                  <div className="reporte-card-mobile__actions">
                    {renderAcciones(reporte)}
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </article>

      {mostrarModalNuevo && (
        <NuevoReporteModal
          onCreated={confirmarNuevoReporte}
          onClose={cerrarNuevoReporte}
        />
      )}

      {reporteDetalle && (
        <DetalleReporteModal
          reporte={reporteDetalle}
          onClose={cerrarDetalle}
        />
      )}
    </section>
  );
}

export default ChoferReportesPage;
