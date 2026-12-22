import PaginacionTabla from "../components/PaginacionTabla";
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
import { formatearHorarioReporte } from "../utils/fechaOperativa";

function ChoferReportesPage() {
  const [reportes, setReportes] = useState([]);
  const [reporteDetalle, setReporteDetalle] = useState(null);
  const [mostrarModalNuevo, setMostrarModalNuevo] = useState(false);
  const [mensajeReportes, setMensajeReportes] = useState("");
  const [busqueda, setBusqueda] = useState("");
  const [filtroEstado, setFiltroEstado] = useState("todos");
  const [desde, setDesde] = useState("");
  const [hasta, setHasta] = useState("");
  const [pagina, setPagina] = useState(1);
  const [paginacion, setPaginacion] = useState({ pagina: 1, por_pagina: 20, total: 0, total_paginas: 1 });
  const [cargando, setCargando] = useState(true);
  const [errorCarga, setErrorCarga] = useState("");
  const [recarga, setRecarga] = useState(0);

  useEffect(() => {
    const controlador = new AbortController();
    const tarea = window.setTimeout(async () => {
      setErrorCarga("");
      try {
        const parametros = new URLSearchParams({ pagina: String(pagina), buscar: busqueda, estado: filtroEstado, desde, hasta });
        const resultado = await fetchConToken(
          `${import.meta.env.VITE_API_URL || "http://localhost:5000"}/api/choferes/mis-reportes?${parametros}`,
          { method: "GET", signal: controlador.signal },
        );
        if (!resultado || controlador.signal.aborted) return;
        const { respuesta, data } = resultado;
        if (!respuesta.ok) throw new Error(data.mensaje || "No pudimos cargar tus reportes.");
        if (!Array.isArray(data.reportes) || !data.paginacion) throw new Error("No pudimos cargar el listado paginado. Volvé a intentarlo.");
        setReportes(data.reportes);
        setPaginacion(data.paginacion);
      } catch (error) {
        if (!controlador.signal.aborted) { setErrorCarga(error.message); setReportes([]); }
      } finally {
        if (!controlador.signal.aborted) setCargando(false);
      }
    }, 250);
    return () => { window.clearTimeout(tarea); controlador.abort(); };
  }, [pagina, busqueda, filtroEstado, desde, hasta, recarga]);

  const cambiarFiltro = (actualizar, valor) => { setCargando(true); setPagina(1); actualizar(valor); };
  const actualizarReportes = () => { setCargando(true); setRecarga((valor) => valor + 1); };
  const cambiarPagina = (valor) => { setCargando(true); setPagina(valor); };
  const hayFiltros = Boolean(busqueda.trim() || filtroEstado !== "todos" || desde || hasta);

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
    setPagina(1);
    actualizarReportes();
  };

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
              maxLength={120}
              onChange={(e) => cambiarFiltro(setBusqueda, e.target.value)}
              placeholder="Buscar por ID, descripción, camión..."
            />
          </div>

          <div className="reportes-filtro-select">
            <label htmlFor="filtroEstado">Estado</label>
            <select
              id="filtroEstado"
              value={filtroEstado}
              onChange={(e) => cambiarFiltro(setFiltroEstado, e.target.value)}
            >
              <option value="todos">Todos</option>
              <option value="pendiente">Pendiente</option>
              <option value="en revision">En revisión</option>
              <option value="resuelto">Resuelto</option>
              <option value="cancelado">Cancelado</option>
            </select>
          </div>
          <div className="reportes-filtro-busqueda">
            <label htmlFor="reportes-desde">Desde</label>
            <input id="reportes-desde" type="date" value={desde} onChange={(e) => cambiarFiltro(setDesde, e.target.value)} />
          </div>
          <div className="reportes-filtro-busqueda">
            <label htmlFor="reportes-hasta">Hasta</label>
            <input id="reportes-hasta" type="date" value={hasta} onChange={(e) => cambiarFiltro(setHasta, e.target.value)} />
          </div>
        </div>

        {mensajeReportes && (
          <FormMessage variant="success">
            {mensajeReportes}
          </FormMessage>
        )}

        {errorCarga && <FormMessage variant="error">{errorCarga}<DashboardAction action="retry" variant="secondary" compact onClick={actualizarReportes}>Volver a intentar</DashboardAction></FormMessage>}

        {cargando ? <p className="reportes-carga" role="status">Cargando reportes…</p> : errorCarga ? null : reportes.length === 0 && !hayFiltros ? (
          <FormMessage variant="info" title="Sin reportes" announce={false}>
            No tenés reportes registrados.
          </FormMessage>
        ) : reportes.length === 0 ? (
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
                  {reportes.map((reporte) => (
                    <tr key={reporte.id_reporte}>
                      <td>{reporte.id_reporte}</td>
                      <td className="trukly-cell--date">{formatearHorarioReporte(reporte.fecha_hora, true)}</td>
                      <td>{reporte.camion_nombre || "Camión sin datos"}</td>
                      <td className="reportes-table__descripcion trukly-cell--description">
                        {reporte.descripcion}
                      </td>
                      <td>
                        <StatusBadge state={reporte.estado}>
                          {getEstadoLabel(reporte.estado)}
                        </StatusBadge>
                      </td>
                      <td className="trukly-cell--date">{reporte.fecha_resolucion ? formatearHorarioReporte(reporte.fecha_resolucion, true) : "-"}</td>
                      <td className="reportes-table__acciones trukly-cell--actions">
                        {renderAcciones(reporte)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="reportes-cards-mobile">
              {reportes.map((reporte) => (
                <div key={reporte.id_reporte} className="reporte-card-mobile">
                  <div className="reporte-card-mobile__header">
                    <div>
                      <p className="reporte-card-mobile__titulo">
                        Reporte #{reporte.id_reporte}
                      </p>
                      <p className="reporte-card-mobile__fecha">
                        {formatearHorarioReporte(reporte.fecha_hora, true)}
                      </p>
                    </div>
                    <StatusBadge state={reporte.estado}>
                      {getEstadoLabel(reporte.estado)}
                    </StatusBadge>
                  </div>

                  <div className="reporte-card-mobile__body">
                    <div className="reporte-card-mobile__field">
                      <span>Camión</span>
                      <p>{reporte.camion_nombre || "Camión sin datos"}</p>
                    </div>
                    <div className="reporte-card-mobile__field">
                      <span>Resolución</span>
                      <p>{reporte.fecha_resolucion ? formatearHorarioReporte(reporte.fecha_resolucion, true) : "-"}</p>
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
        {!errorCarga && <PaginacionTabla nombre="reportes" cargando={cargando} tabla={{
          pagina: paginacion.pagina, total: paginacion.total, totalPaginas: paginacion.total_paginas,
          desde: paginacion.total ? (paginacion.pagina - 1) * paginacion.por_pagina + 1 : 0,
          hasta: Math.min(paginacion.pagina * paginacion.por_pagina, paginacion.total), irAPagina: cambiarPagina,
        }} />}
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
