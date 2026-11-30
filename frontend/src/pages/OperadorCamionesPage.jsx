import PaginacionTabla from "../components/PaginacionTabla";
import useTablaPaginada from "../hooks/useTablaPaginada";
import StatusBadge from "../components/StatusBadge";
import FormMessage from "../components/FormMessage";
import { useState, useMemo, useEffect } from "react";
import { FaSearch, FaTruck } from "react-icons/fa";
import { fetchConToken } from "../utils/fetchConToken";
import "./OperadorCamionesPage.css";

const ESTADO_OPCIONES = ["todos", "disponible", "en viaje", "en mantenimiento", "inactivo"];

function OperadorCamionesPage() {
  const [camiones, setCamiones] = useState([]);
  const [busqueda, setBusqueda] = useState("");
  const [filtroEstado, setFiltroEstado] = useState("todos");

  const [errorCarga, setErrorCarga] = useState("");
  const [cargando, setCargando] = useState(true);

  useEffect(() => {
    const controller = new AbortController();
    const cargar = async () => {
      try {
        const resultado = await fetchConToken(`${import.meta.env.VITE_API_URL || "http://localhost:5000"}/api/operador/camiones`, { method: "GET", signal: controller.signal });
        if (!resultado || controller.signal.aborted) return;
        const { respuesta, data } = resultado;
        if (!respuesta.ok) throw new Error(data.mensaje || "No se pudieron cargar los camiones.");
        setCamiones(Array.isArray(data) ? data : []);
      } catch (error) {
        if (!controller.signal.aborted) setErrorCarga(error.name === "TypeError" ? "No pudimos conectar con el servidor. Volvé a intentarlo." : error.message);
      } finally {
        if (!controller.signal.aborted) setCargando(false);
      }
    };
    cargar();
    return () => controller.abort();
  }, []);

  const camionesFiltrados = useMemo(() => {
    return camiones.filter((c) => {
      const texto = busqueda.toLowerCase();
      const coincideTexto =
        c.matricula?.toLowerCase().includes(texto) ||
        c.marca?.toLowerCase().includes(texto) ||
        c.modelo?.toLowerCase().includes(texto) ||
        c.id_camion?.toString().includes(texto);
      const coincideEstado = filtroEstado === "todos" || c.estado === filtroEstado;
      return coincideTexto && coincideEstado;
    });
  }, [camiones, busqueda, filtroEstado]);

  const tabla = useTablaPaginada(camionesFiltrados, { id: "id_camion", filtros: [busqueda, filtroEstado] });

  return (
    <section className="op-camiones-page">
      <div className="op-camiones-header trukly-page-heading">
        <div>
          <span>Operador logístico</span>
          <h1>Camiones</h1>
          <p>Consultá el estado actual de la flota disponible.</p>
        </div>
        <div className="dashboard-heading-icon" aria-hidden="true"><FaTruck /></div>
      </div>

      <article className="operator-table-card">
        <div className="operator-table-card__header">
          <h2>Listado de camiones</h2>
          <span>{camionesFiltrados.length} resultado{camionesFiltrados.length !== 1 ? "s" : ""}</span>
        </div>

        <div className="op-camiones-filtros">
          <div className="op-camiones-search">
            <FaSearch className="op-camiones-search__icon" />
            <input
              type="text"
              placeholder="Buscar por matrícula, marca o modelo..."
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
            />
          </div>
          <div className="op-camiones-estado-tabs">
            {ESTADO_OPCIONES.map((estado) => (
              <button
                key={estado}
                type="button"
                className={`op-camiones-tab ${filtroEstado === estado ? "op-camiones-tab--active" : ""}`}
                onClick={() => setFiltroEstado(estado)}
              >
                {estado === "todos" ? "Todos" : estado}
              </button>
            ))}
          </div>
        </div>

        {errorCarga ? <FormMessage variant="error">{errorCarga}</FormMessage> : cargando ? <p role="status">Cargando camiones…</p> : camionesFiltrados.length === 0 ? (
          <p className="admin-message">No se encontraron camiones.</p>
        ) : (
          <div tabIndex={0} role="region" aria-label="Desplazar tabla: Camiones disponibles" className="operator-table-wrap trukly-table-scroll">
            <table aria-label="Camiones disponibles" className="operator-table trukly-data-table">
              <thead>
                <tr>
                  <th scope="col">#</th>
                  <th scope="col">Matrícula</th>
                  <th scope="col">Marca</th>
                  <th scope="col">Modelo</th>
                  <th scope="col">Capacidad</th>
                  <th scope="col">Nro. Tanque</th>
                  <th scope="col">Estado</th>
                </tr>
              </thead>
              <tbody>
                {tabla.filas.map((camion) => (
                  <tr key={camion.id_camion}>
                    <td className="operator-table__id trukly-cell--id">{camion.id_camion}</td>
                    <td>{camion.matricula}</td>
                    <td>{camion.marca}</td>
                    <td>{camion.modelo}</td>
                    <td>{camion.capacidad_carga} kg</td>
                    <td>{camion.nroTanque}</td>
                    <td>
                      <StatusBadge state={camion.estado} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {!(cargando || errorCarga) && <PaginacionTabla tabla={tabla} nombre="camiones" />}
      </article>
    </section>
  );
}

export default OperadorCamionesPage;
