import PaginacionTabla from "../components/PaginacionTabla";
import useTablaPaginada from "../hooks/useTablaPaginada";
import DashboardAction from "../components/DashboardAction";
import StatusBadge from "../components/StatusBadge";
import FormMessage from "../components/FormMessage";
import { useEffect, useState } from "react";
import { FaClipboardList } from "react-icons/fa";
import { fetchConToken } from "../utils/fetchConToken";
import { formatearHorarioReporte } from "../utils/fechaOperativa";
import MecanicoResolverModal from "../components/MecanicoResolverModal";
import "./MecanicoReportesPage.css";

const CAMION_SIN_DATOS = "Camión sin datos";

function MecanicoReportesPage() {
  const [reportes, setReportes] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [mensaje, setMensaje] = useState("");
  const [error, setError] = useState("");
  const [textoBusqueda, setTextoBusqueda] = useState("");
  const [filtroEstado, setFiltroEstado] = useState("todos");
  const [filtroCamion, setFiltroCamion] = useState("todos");

  const [reporteSeleccionado, setReporteSeleccionado] = useState(null);
  const [notaReparacion, setNotaReparacion] = useState("");
  const [resolviendo, setResolviendo] = useState(false);

  const cargarReportes = async () => {
    try {
      setCargando(true);
      setError("");

      const resultado = await fetchConToken(
        `${import.meta.env.VITE_API_URL || "http://localhost:5000"}/api/mecanico/reportes`,
        {
          method: "GET",
        }
      );

      if (!resultado) return;

      const { respuesta, data } = resultado;

      if (!respuesta.ok) {
        throw new Error(
          data.mensaje || data.msg || "Error al cargar los reportes"
        );
      }

      setReportes(data.reportes || []);
    } catch (error) {
      setError(error.message);
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => {
    const tarea = window.setTimeout(cargarReportes, 0);
    return () => window.clearTimeout(tarea);
  }, []);

  const abrirModalResolver = (reporte) => {
    setMensaje("");
    setError("");
    setReporteSeleccionado(reporte);
    setNotaReparacion("");
  };

  const cerrarModalResolver = () => {
    setReporteSeleccionado(null);
    setNotaReparacion("");
  };

  const estadosDisponibles = [
    ...new Set(reportes.map((reporte) => reporte.estado).filter(Boolean)),
  ];

  const camionesDisponibles = new Map(
    reportes
      .filter((reporte) => reporte.Camion_id_camion)
      .map((reporte) => [reporte.Camion_id_camion, reporte.camion_nombre])
  );

  const reportesFiltrados = reportes.filter((reporte) => {
    const texto = textoBusqueda.trim().toLowerCase();

    const coincideBusqueda =
      texto === "" ||
      reporte.id_reporte?.toString().includes(texto) ||
      reporte.fecha_hora?.toLowerCase().includes(texto) ||
      reporte.Camion_id_camion?.toString().includes(texto) ||
      reporte.camion_nombre?.toLowerCase().includes(texto) ||
      reporte.descripcion?.toLowerCase().includes(texto) ||
      reporte.nota_reparacion?.toLowerCase().includes(texto);

    const coincideEstado =
      filtroEstado === "todos" || reporte.estado === filtroEstado;

    const coincideCamion =
      filtroCamion === "todos" ||
      reporte.Camion_id_camion?.toString() === filtroCamion;

    return coincideBusqueda && coincideEstado && coincideCamion;
  });

  const resolverReporte = async (e) => {
    e.preventDefault();

    if (!reporteSeleccionado) return;

    if (notaReparacion.trim() === "") {
      setError("Tenés que escribir una nota de reparación");
      return;
    }

    try {
      setResolviendo(true);
      setMensaje("");
      setError("");

      const resultado = await fetchConToken(
        `${import.meta.env.VITE_API_URL || "http://localhost:5000"}/api/mecanico/reportes/${reporteSeleccionado.id_reporte}/resolver`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            nota_reparacion: notaReparacion,
          }),
        }
      );

      if (!resultado) return;

      const { respuesta, data } = resultado;

      if (!respuesta.ok) {
        throw new Error(
          data.mensaje || data.msg || "Error al resolver el reporte"
        );
      }

      setReportes((reportesActuales) =>
        reportesActuales.map((reporte) =>
          reporte.id_reporte === reporteSeleccionado.id_reporte
            ? data.reporte
            : reporte
        )
      );

      setMensaje(data.mensaje || "Reporte marcado como resuelto");
      cerrarModalResolver();
    } catch (error) {
      setError(error.message);
    } finally {
      setResolviendo(false);
    }
  };

  const tabla = useTablaPaginada(reportesFiltrados, { id: "id_reporte", filtros: [textoBusqueda, filtroEstado, filtroCamion], fecha: "fecha_hora" });

  if (cargando) {
    return (
      <section className="mecanico-reportes-page">
        <p className="mecanico-message">Cargando reportes...</p>
      </section>
    );
  }

  return (
    <section className="mecanico-reportes-page">
      <div className="mecanico-reportes-header trukly-page-heading">
        <div>
          <span>Reportes</span>
          <h1>Reportes asignados</h1>
          <p>
            Revisá las fallas asignadas y marcá como resueltos los trabajos que
            ya fueron reparados.
          </p>
        </div>

        <div className="mecanico-reportes-header__icon">
          <FaClipboardList />
        </div>
      </div>

      {mensaje && <FormMessage variant="success">{mensaje}</FormMessage>}

      {error && <FormMessage variant="error">{error}</FormMessage>}

      <div className="mecanico-reportes-card">
        {reportes.length === 0 ? (
          <p className="mecanico-empty">No tenés reportes asignados por ahora.</p>
        ) : (
          <>
            <div className="mecanico-reportes-filtros">
              <label className="mecanico-reportes-filtro mecanico-reportes-filtro--busqueda">
                <span>Buscar reporte</span>
                <input
                  type="text"
                  value={textoBusqueda}
                  onChange={(e) => setTextoBusqueda(e.target.value)}
                  placeholder="Buscar por ID, fecha, camión, descripción..."
                />
              </label>

              <label className="mecanico-reportes-filtro">
                <span>Estado</span>
                <select
                  value={filtroEstado}
                  onChange={(e) => setFiltroEstado(e.target.value)}
                >
                  <option value="todos">Todos</option>
                  {estadosDisponibles.map((estado) => (
                    <option key={estado} value={estado}>
                      {estado}
                    </option>
                  ))}
                </select>
              </label>

              <label className="mecanico-reportes-filtro">
                <span>Camión</span>
                <select
                  value={filtroCamion}
                  onChange={(e) => setFiltroCamion(e.target.value)}
                >
                  <option value="todos">Todos</option>
                  {Array.from(camionesDisponibles, ([id, nombre]) => (
                    <option key={id} value={id}>
                      {nombre || CAMION_SIN_DATOS}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            {reportesFiltrados.length === 0 ? (
              <p className="mecanico-empty mecanico-empty--filtrado">
                No hay reportes que coincidan con los filtros.
              </p>
            ) : (
              <div tabIndex={0} role="region" aria-label="Desplazar tabla: Reportes asignados" className="mecanico-reportes-table-wrap trukly-table-scroll">
            <table aria-label="Reportes asignados" className="mecanico-reportes-table trukly-data-table">
              <thead>
                <tr>
                  <th scope="col">ID</th>
                  <th scope="col">Fecha</th>
                  <th scope="col">Camión</th>
                  <th scope="col">Descripción</th>
                  <th scope="col">Estado</th>
                  <th scope="col">Nota reparación</th>
                  <th scope="col">Acción</th>
                </tr>
              </thead>

              <tbody>
                {tabla.filas.map((reporte) => (
                  <tr key={reporte.id_reporte}>
                    <td>#{reporte.id_reporte}</td>
                    <td className="trukly-cell--date">{formatearHorarioReporte(reporte.fecha_hora, true)}</td>
                    <td>{reporte.camion_nombre || CAMION_SIN_DATOS}</td>
                    <td className="trukly-cell--description">{reporte.descripcion}</td>
                    <td>
                      <StatusBadge state={reporte.estado} />
                    </td>
                    <td>
                      {reporte.nota_reparacion ? (
                        <span className="mecanico-nota">
                          {reporte.nota_reparacion}
                        </span>
                      ) : (
                        <span className="mecanico-muted">-</span>
                      )}
                    </td>
                    <td className="trukly-cell--actions">
                      {["pendiente", "en revision"].includes(reporte.estado) ? (
                        <DashboardAction action="confirm" variant="success" compact
                          type="button"
                          className="mecanico-action-btn"
                          onClick={() => abrirModalResolver(reporte)}
                        >

                          Resolver
                        </DashboardAction>
                      ) : (
                        <StatusBadge state={reporte.estado} />
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
              </div>
            )}
          </>
        )}
      </div>

        {!(cargando || error) && <PaginacionTabla tabla={tabla} nombre="reportes" />}

      <MecanicoResolverModal
        reporte={reporteSeleccionado}
        notaReparacion={notaReparacion}
        setNotaReparacion={setNotaReparacion}
        resolviendo={resolviendo}
        onClose={cerrarModalResolver}
        onSubmit={resolverReporte}
      />
    </section>
  );
}

export default MecanicoReportesPage;
