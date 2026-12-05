import PaginacionTabla from "../components/PaginacionTabla";
import useTablaPaginada from "../hooks/useTablaPaginada";
import MaintenanceCount from "../components/MaintenanceCount";
import DashboardAction from "../components/DashboardAction";
import StatusBadge from "../components/StatusBadge";
import FormMessage from "../components/FormMessage";
import { useEffect, useState } from "react";
import { FaSearch, FaTools, FaTruck } from "react-icons/fa";
import { fetchConToken } from "../utils/fetchConToken";
import MecanicoMantenimientoModal from "../components/MecanicoMantenimientoModal";
import "./MecanicoMantenimientoPage.css";

function MecanicoMantenimientoPage() {
  const [camiones, setCamiones] = useState([]);
  const [busqueda, setBusqueda] = useState("");
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");

  const [modalAbierto, setModalAbierto] = useState(false);
  const [detalleMantenimiento, setDetalleMantenimiento] = useState(null);
  const [cargandoDetalle, setCargandoDetalle] = useState(false);
  const [errorDetalle, setErrorDetalle] = useState("");

  const cargarCamiones = async () => {
    try {
      setCargando(true);
      setError("");

      const resultado = await fetchConToken(
        `${import.meta.env.VITE_API_URL || "http://localhost:5000"}/api/mecanico/camiones-mantenimiento`,
        {
          method: "GET",
        }
      );

      if (!resultado) return;

      const { respuesta, data } = resultado;

      if (!respuesta.ok) {
        throw new Error(
          data.mensaje ||
            data.msg ||
            "Error al cargar los camiones"
        );
      }

      setCamiones(data.camiones || []);
    } catch (error) {
      setError(error.message);
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => {
    const tarea = window.setTimeout(cargarCamiones, 0);
    return () => window.clearTimeout(tarea);
  }, []);

  const normalizarTexto = (texto) => {
    return texto?.toString().trim().toLowerCase() || "";
  };

  const camionesFiltrados = camiones.filter((item) => {
    const textoBusqueda = normalizarTexto(busqueda);
    const camion = item.camion;

    return (
      normalizarTexto(camion?.matricula).includes(textoBusqueda) ||
      normalizarTexto(camion?.marca).includes(textoBusqueda) ||
      normalizarTexto(camion?.modelo).includes(textoBusqueda) ||
      normalizarTexto(camion?.estado).includes(textoBusqueda)
    );
  });

  const verMantenimiento = async (idCamion) => {
    try {
      setModalAbierto(true);
      setCargandoDetalle(true);
      setErrorDetalle("");
      setDetalleMantenimiento(null);

      const resultado = await fetchConToken(
        `${import.meta.env.VITE_API_URL || "http://localhost:5000"}/api/mecanico/camiones/${idCamion}/mantenimiento`,
        {
          method: "GET",
        }
      );

      if (!resultado) return;

      const { respuesta, data } = resultado;

      if (!respuesta.ok) {
        throw new Error(
          data.mensaje ||
            data.msg ||
            "Error al cargar el mantenimiento del camión"
        );
      }

      setDetalleMantenimiento(data);
    } catch (error) {
      setErrorDetalle(error.message);
    } finally {
      setCargandoDetalle(false);
    }
  };

  const cerrarModal = () => {
    setModalAbierto(false);
    setDetalleMantenimiento(null);
    setErrorDetalle("");
  };

  const tabla = useTablaPaginada(camionesFiltrados, { id: "camion.id_camion", filtros: [busqueda] });

  if (cargando) {
    return (
      <section className="mecanico-mantenimiento-page">
        <p className="mecanico-mantenimiento-message">
          Cargando camiones...
        </p>
      </section>
    );
  }

  return (
    <section className="mecanico-mantenimiento-page">
      <div className="mecanico-mantenimiento-header trukly-page-heading">
        <div>
          <span>Control de unidades</span>

          <h1>Mantenimiento</h1>

          <p>
            Consultá los reportes pendientes y el historial de reparaciones de
            cada camión.
          </p>
        </div>

        <div className="mecanico-mantenimiento-header__icon">
          <FaTools />
        </div>
      </div>

      {error && (
        <FormMessage variant="error">
          {error}
        </FormMessage>
      )}

      <div className="mecanico-mantenimiento-toolbar">
        <div className="mecanico-mantenimiento-search">
          <FaSearch />

          <input
            type="text"
            placeholder="Buscar por matrícula, marca, modelo o estado..."
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
          />
        </div>
      </div>

      <div tabIndex={0} role="region" aria-label="Desplazar tabla: Mantenimiento de camiones" className="mecanico-mantenimiento-table-wrap trukly-table-scroll">
        <table aria-label="Mantenimiento de camiones" className="mecanico-mantenimiento-table trukly-data-table">
          <thead>
            <tr>
              <th scope="col">Camión</th>
              <th scope="col">Marca</th>
              <th scope="col">Modelo</th>
              <th scope="col">Estado</th>
              <th scope="col">Pendientes</th>
              <th scope="col">Reparaciones realizadas</th>
              <th scope="col">Acción</th>
            </tr>
          </thead>

          <tbody>
            {camionesFiltrados.length === 0 ? (
              <tr>
                <td colSpan="7">
                  <div className="mecanico-mantenimiento-empty">
                    <FaTruck />
                    <p>No se encontraron camiones.</p>
                  </div>
                </td>
              </tr>
            ) : (
              tabla.filas.map((item) => {
                const camion = item.camion;

                return (
                  <tr key={camion.id_camion}>
                    <td data-label="Camión">
                      <div className="mecanico-mantenimiento-camion">
                        <div className="mecanico-mantenimiento-camion__icon">
                          <FaTruck />
                        </div>

                        <div>
                          <strong>{camion.marca || "Camión"} {camion.modelo || ""}</strong>
                          <span>{camion.matricula || "Matrícula sin datos"}</span>
                        </div>
                      </div>
                    </td>

                    <td data-label="Marca">
                      {camion.marca || "-"}
                    </td>

                    <td data-label="Modelo">
                      {camion.modelo || "-"}
                    </td>

                    <td data-label="Estado">
                      <StatusBadge state={camion.estado} />
                    </td>

                    <td data-label="Pendientes">
                      <MaintenanceCount value={item.cantidad_reportes_pendientes} kind="pending" />
                    </td>

                    <td data-label="Reparaciones realizadas">
                      <MaintenanceCount value={item.cantidad_reparaciones_realizadas} kind="resolved" />
                    </td>

                    <td className="trukly-cell--actions" data-label="Acción">
                      <DashboardAction action="view" variant="secondary" compact
                        type="button"
                        className="mecanico-mantenimiento-action"
                        onClick={() =>
                          verMantenimiento(camion.id_camion)
                        }
                      >

                        Ver mantenimiento
                      </DashboardAction>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

        {!(cargando || error) && <PaginacionTabla tabla={tabla} nombre="camiones" />}

      <MecanicoMantenimientoModal
        abierto={modalAbierto}
        onCerrar={cerrarModal}
        detalle={detalleMantenimiento}
        cargando={cargandoDetalle}
        error={errorDetalle}
      />
    </section>
  );
}

export default MecanicoMantenimientoPage;
