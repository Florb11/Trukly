import PaginacionTabla from "../components/PaginacionTabla";
import useTablaPaginada from "../hooks/useTablaPaginada";
import DashboardAction from "../components/DashboardAction";
import MetricCard from "../components/MetricCard";
import StatusBadge from "../components/StatusBadge";
import FormMessage from "../components/FormMessage";
import { regresoReal } from "../utils/regresoReal";
import { viajesMasRecientes } from "../utils/ordenChofer";
import { useEffect, useState } from "react";
import { FaClipboardList, FaCheckCircle, FaClock, FaRoute } from "react-icons/fa";
import DetalleViajeModal from "../components/DetalleViajeModal";
import "./ViajesTruckerPage.css";
import { fetchConToken } from "../utils/fetchConToken";

function ViajesTruckerPage({ title = "Panel del chofer" }) {
  const [viajes, setViajes] = useState([]);
  const [cargandoViajes, setCargandoViajes] = useState(true);
  const [errorViajes, setErrorViajes] = useState("");
  const [accionando, setAccionando] = useState(null);
  const [viajeDetalle, setViajeDetalle] = useState(null);

  const usuario = JSON.parse(localStorage.getItem("usuario"));

  const cargarViajes = async () => {
    try {
      setCargandoViajes(true);
      setErrorViajes("");

      const resultado = await fetchConToken(`${import.meta.env.VITE_API_URL || "http://localhost:5000"}/api/choferes/mis-viajes`, {
        method: "GET",
      });

      if (!resultado) return;

      const { respuesta, data } = resultado;

      if (!respuesta.ok) {
        throw new Error(data.mensaje || data.msg || "Error al cargar viajes");
      }

      setViajes(viajesMasRecientes(Array.isArray(data) ? data : []));
    } catch (error) {
      setErrorViajes(error.message);
      setViajes([]);
    } finally {
      setCargandoViajes(false);
    }
  };

  useEffect(() => {
    const tarea = window.setTimeout(cargarViajes, 0);
    return () => window.clearTimeout(tarea);
  }, []);

  const aceptarViaje = async (idViaje) => {
    setAccionando(idViaje);
    try {
      const resultado = await fetchConToken(
        `${import.meta.env.VITE_API_URL || "http://localhost:5000"}/api/choferes/viajes/${idViaje}/aceptar`,
        { method: "PUT" }
      );
      if (!resultado) return;
      const { respuesta, data } = resultado;
      if (!respuesta.ok) throw new Error(data.mensaje || "Error al aceptar el viaje");
      cargarViajes();
    } catch (error) {
      setErrorViajes(error.message);
    } finally {
      setAccionando(null);
    }
  };

  const viajesActivos = viajes.filter((v) => v.estado?.toLowerCase() === "en curso").length;
  const viajesPendientes = viajes.filter((v) => v.estado?.toLowerCase() === "pendiente").length;
  const viajesFinalizados = viajes.filter((v) => v.estado?.toLowerCase() === "finalizado").length;

  const tabla = useTablaPaginada(viajes, { id: "id_viaje", filtros: [], fecha: "fecha_asignacion" });

  return (
    <section className="chofer-page">
      <div className="chofer-page__header trukly-page-heading">
        <div>
          <span>Dashboard</span>
          <h1>{title}</h1>
          <p>
            Bienvenido, {usuario?.nombre}. Aquí podés ver tus viajes asignados y
            su estado actual.
          </p>
        </div>
        <div className="dashboard-heading-icon" aria-hidden="true">
          <FaRoute />
        </div>
      </div>

      <div className="chofer-page__grid">
        <MetricCard label="Viajes en curso" value={viajesActivos} detail="Activos ahora" icon={<FaClipboardList />} tone="cyan" />

        <MetricCard label="Viajes pendientes" value={viajesPendientes} detail="Sin iniciar" icon={<FaClock />} tone="amber" />

        <MetricCard label="Viajes finalizados" value={viajesFinalizados} detail="Completados" icon={<FaCheckCircle />} tone="slate" />
      </div>

      {errorViajes && (
        <FormMessage variant="error">{errorViajes}</FormMessage>
      )}

      <article className="chofer-table-card">
        <div className="chofer-table-card__header">
          <h2>Mis viajes asignados</h2>
          <span>Más recientes primero</span>
        </div>

        {cargandoViajes ? (
          <p className="admin-message">Cargando viajes...</p>
        ) : viajes.length === 0 ? (
          <p className="admin-message">No tenés viajes asignados.</p>
        ) : (
          <div tabIndex={0} role="region" aria-label="Desplazar tabla: Mis viajes" className="chofer-table-wrap trukly-table-scroll">
            <table aria-label="Mis viajes" className="chofer-table trukly-data-table">
              <thead>
                <tr>
                  <th scope="col">Origen</th>
                  <th scope="col">Destino</th>
                  <th scope="col">Fecha salida</th>
                  <th scope="col">Llegada estimada</th><th scope="col">Regreso real (QR)</th>
                  <th scope="col">Estado</th>
                  <th scope="col">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {tabla.filas.map((viaje) => {
                  const estadoLower = viaje.estado?.toLowerCase();
                  return (
                    <tr key={viaje.id_viaje}>
                      <td>{viaje.origen}</td>
                      <td>{viaje.destino}</td>
                      <td className="trukly-cell--date">{viaje.fecha_salida}</td>
                      <td className="trukly-cell--date">{viaje.fecha_llegada || "Sin estimación"}</td><td className="trukly-cell--date">{regresoReal(viaje)}</td>
                      <td>
                        <StatusBadge state={viaje.estado} />
                      </td>
                      <td className="chofer-table__acciones trukly-cell--actions">
                        <DashboardAction action="view" variant="secondary" compact
                          type="button"
                          className="chofer-btn-accion chofer-btn-accion--detalle"
                          onClick={() => setViajeDetalle(viaje)}
                        >
                          Ver detalle
                        </DashboardAction>
                        {estadoLower === "pendiente" && (
                          <DashboardAction action="confirm" variant="success" compact
                            type="button"
                            className="chofer-btn-accion chofer-btn-accion--aceptar"
                            disabled={accionando === viaje.id_viaje}
                            onClick={() => aceptarViaje(viaje.id_viaje)}
                          >
                            {accionando === viaje.id_viaje ? "Procesando..." : "Aceptar viaje"}
                          </DashboardAction>
                        )}
                        {["aceptado", "en curso"].includes(estadoLower) && (
                          <span className="chofer-qr-indicacion">{estadoLower === "aceptado" ? "Aceptado. Escaneá el QR de salida en la app móvil." : "Escaneá el QR de regreso para finalizar."}</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        {!(cargandoViajes || errorViajes) && <PaginacionTabla tabla={tabla} nombre="viajes" />}
      </article>

      {viajeDetalle && (
        <DetalleViajeModal
          viaje={viajeDetalle}
          onClose={() => setViajeDetalle(null)}
        />
      )}
    </section>
  );
}

export default ViajesTruckerPage;
