import DashboardAction from "../components/DashboardAction";
import MetricCard from "../components/MetricCard";
import StatusBadge from "../components/StatusBadge";
import FormMessage from "../components/FormMessage";
import { regresoReal } from "../utils/regresoReal";
import TiempoViajeDetalle from "../components/TiempoViajeDetalle";
import ConfirmarAccionModal from "../components/ConfirmarAccionModal";
import CargasViajeDetalle from "../components/CargasViajeDetalle";
import HistorialViaje from "../components/HistorialViaje";
import { useSearchParams } from "react-router-dom";
import { useCallback, useEffect, useState } from "react";
import {
  FaEye,
  FaTimesCircle,
  FaRoute,
  FaClipboardList,
  FaTruck,
  FaUser,
  FaMapMarkerAlt,
} from "react-icons/fa";
import { fetchConToken } from "../utils/fetchConToken";
import "./AdminViajesPage.css";

function AdminViajesPage() {
  const [parametros, setParametros] = useSearchParams();
  const idViajeEnlace = parametros.get("viaje");
  const [viajes, setViajes] = useState([]);
  const [viajeDetalle, setViajeDetalle] = useState(null);
  const [viajeCancelar, setViajeCancelar] = useState(null);
  const [confirmacionCancelacion, setConfirmacionCancelacion] = useState(null);
  const [errorCancelacion, setErrorCancelacion] = useState("");
  const cerrarConfirmacionCancelacion = useCallback(() => setConfirmacionCancelacion(null), []);
  const [motivoCancelacion, setMotivoCancelacion] = useState("");
  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [mensaje, setMensaje] = useState("");
  const [error, setError] = useState("");

  const cargarViajes = async () => {
    try {
      setCargando(true);
      setError("");
      setMensaje("");

      const resultado = await fetchConToken(
        `${import.meta.env.VITE_API_URL || "http://localhost:5000"}/api/admin/viajes`,
        { method: "GET" }
      );

      if (!resultado) return;

      const { respuesta, data } = resultado;

      if (!respuesta.ok) {
        throw new Error(data.mensaje || data.msg || "Error al cargar viajes");
      }

      setViajes(data);
    } catch (err) {
      setError(err.message);
      setViajes([]);
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => {
    const tarea = window.setTimeout(cargarViajes, 0);
    return () => window.clearTimeout(tarea);
  }, []);

  const abrirDetalle = useCallback(async (idViaje) => {
    try {
      setError("");
      setMensaje("");

      const resultado = await fetchConToken(
        `${import.meta.env.VITE_API_URL || "http://localhost:5000"}/api/admin/viajes/${idViaje}`,
        { method: "GET" }
      );

      if (!resultado) return;

      const { respuesta, data } = resultado;

      if (!respuesta.ok) {
        throw new Error(data.mensaje || data.msg || "Error al obtener detalle");
      }

      let detalle = data;
      if (!data.chofer_nombre || !data.camion_nombre || !data.operador_nombre) {
        const apiUrl = import.meta.env.VITE_API_URL || "http://localhost:5000";
        const resultados = await Promise.all([
          fetchConToken(`${apiUrl}/api/admin/usuarios`, { method: "GET" }),
          fetchConToken(`${apiUrl}/api/admin/camiones`, { method: "GET" }),
        ]);
        if (resultados.some((resultado) => !resultado)) return;
        for (const resultado of resultados) {
          if (!resultado.respuesta.ok) {
            throw new Error(resultado.data.mensaje || "Error al cargar los nombres del viaje");
          }
        }

        const usuarios = new Map(
          (resultados[0].data.usuarios || []).map((usuario) => [String(usuario.id_usuario), usuario])
        );
        const nombreUsuario = (id) => {
          const usuario = usuarios.get(String(id));
          return usuario ? [usuario.nombre, usuario.apellido].filter(Boolean).join(" ") : null;
        };
        const camion = (resultados[1].data.camiones || []).find(
          (camion) => String(camion.id_camion) === String(data.Camion_id_camion)
        );

        detalle = {
          ...data,
          chofer_nombre: data.chofer_nombre || nombreUsuario(data.Chofer_Usuario_idUsuario),
          operador_nombre: data.operador_nombre || nombreUsuario(data.OperadorLogistico_Usuario_idUsuario),
          camion_nombre: data.camion_nombre || (camion
            ? `${camion.marca} ${camion.modelo} (${camion.matricula})` : null),
        };
      }

      setViajeDetalle(detalle);
    } catch (err) {
      setError(err.message);
    }
  }, []);

  useEffect(() => {
    if (!idViajeEnlace || !/^\d+$/.test(idViajeEnlace)) return;
    const tarea = window.setTimeout(() => abrirDetalle(idViajeEnlace), 0);
    return () => window.clearTimeout(tarea);
  }, [idViajeEnlace, abrirDetalle]);

  const abrirCancelar = (viaje) => {
    setErrorCancelacion("");
    setViajeCancelar(viaje);
    setMotivoCancelacion("");
    setError("");
    setMensaje("");
  };

  const cerrarModales = () => {
    if (idViajeEnlace) {
      const nuevos = new URLSearchParams(parametros);
      nuevos.delete("viaje");
      setParametros(nuevos, { replace: true });
    }
    setViajeDetalle(null);
    setConfirmacionCancelacion(null);
    setErrorCancelacion("");
    setViajeCancelar(null);
    setMotivoCancelacion("");
  };

  const prepararCancelacion = () => {
    if (!viajeCancelar) return;
    if (!motivoCancelacion.trim()) {
      setErrorCancelacion("Tenés que ingresar un motivo de cancelación");
      return;
    }
    setErrorCancelacion("");
    setConfirmacionCancelacion({ viaje: viajeCancelar, motivo: motivoCancelacion.trim() });
  };

  const cancelarViaje = async () => {
    const confirmacion = confirmacionCancelacion;
    if (!confirmacion) return;
    try {
      setGuardando(true);
      setError("");
      setMensaje("");
      const resultado = await fetchConToken(
        `${import.meta.env.VITE_API_URL || "http://localhost:5000"}/api/admin/viajes/${confirmacion.viaje.id_viaje}/cancelar`,
        { method: "PUT", body: JSON.stringify({ motivo: confirmacion.motivo }), signal: AbortSignal.timeout(20000) }
      );
      if (!resultado) throw new Error("La sesión terminó. Volvé a iniciar sesión.");
      const { respuesta, data } = resultado;
      if (!respuesta.ok) throw new Error(data.mensaje || data.msg || "Error al cancelar viaje");
      setMensaje(data.mensaje || "Viaje cancelado correctamente");
      setViajes((prevViajes) => prevViajes.map((viaje) => viaje.id_viaje === confirmacion.viaje.id_viaje ? data.viaje : viaje));
      cerrarModales();
    } finally {
      setGuardando(false);
    }
  };

  const formatearFecha = (fecha) => {
    if (!fecha) return "-";

    const partes = fecha.split("-");
    if (partes.length !== 3) return fecha;

    return `${partes[2]}/${partes[1]}/${partes[0]}`;
  };

  const puedeCancelarse = (estado) => {
    if (!estado) return false;

    const estadoNormalizado = estado.trim().toLowerCase();

    return ["pendiente", "aceptado"].includes(estadoNormalizado);
  };

  return (
    <section className="admin-viajes-page">
      <div className="admin-viajes-header trukly-page-heading">
        <div>
          <span>Supervisión</span>
          <h1>Viajes</h1>
          <p>
            Visualizá los viajes del sistema y cancelá operaciones cuando sea
            necesario.
          </p>
        </div>

        <div className="admin-viajes-header__icon">
          <FaRoute />
        </div>
      </div>

      <div className="admin-viajes-stats">
        <MetricCard label="Total viajes" value={viajes.length} icon={<FaClipboardList />} tone="violet" />

        <MetricCard label="Activos" value={
              viajes.filter(
                (v) =>
                  v.estado &&
                  v.estado.toLowerCase() !== "cancelado" &&
                  v.estado.toLowerCase() !== "finalizado"
              ).length
            } icon={<FaTruck />} tone="cyan" />

        <MetricCard label="Cancelados" value={
              viajes.filter(
                (v) => v.estado && v.estado.toLowerCase() === "cancelado"
              ).length
            } icon={<FaTimesCircle />} tone="rose" />
      </div>

      {mensaje && <FormMessage variant="success">{mensaje}</FormMessage>}
      {error && <FormMessage variant="error">{error}</FormMessage>}

      <article className="admin-viajes-card">
        <div className="admin-viajes-card__header">
          <div>
            <h2>Listado general</h2>
            <span>Todos los viajes registrados</span>
          </div>
        </div>

        {cargando ? (
          <p className="admin-message">Cargando viajes...</p>
        ) : viajes.length === 0 ? (
          <p className="admin-message">No hay viajes registrados.</p>
        ) : (
          <div tabIndex={0} role="region" aria-label="Desplazar tabla: Viajes" className="admin-viajes-table-wrap trukly-table-scroll">
            <table aria-label="Viajes" className="admin-viajes-table trukly-data-table">
              <thead>
                <tr>
                  <th scope="col">#</th>
                  <th scope="col">Origen</th>
                  <th scope="col">Destino</th>
                  <th scope="col">Salida</th>
                  <th scope="col">Llegada estimada</th><th scope="col">Regreso real (QR)</th>
                  <th scope="col">Recorrido</th>
                  <th scope="col">Estado</th>
                  <th scope="col">Acciones</th>
                </tr>
              </thead>

              <tbody>
                {viajes.map((viaje) => (
                  <tr key={viaje.id_viaje}>
                    <td data-label="#">#{viaje.id_viaje}</td>
                    <td data-label="Origen">{viaje.origen}</td>
                    <td data-label="Destino">{viaje.destino}</td>
                    <td className="trukly-cell--date" data-label="Salida">
                      {formatearFecha(viaje.fecha_salida)}
                    </td>
                    <td className="trukly-cell--date" data-label="Llegada estimada">
                      {formatearFecha(viaje.fecha_llegada)}
                    </td><td className="trukly-cell--date" data-label="Regreso real (QR)">{regresoReal(viaje)}</td>
                    <td data-label="Recorrido">{viaje.recorrido} km</td>
                    <td data-label="Estado">
                      <StatusBadge state={viaje.estado} />
                    </td>
                    <td className="trukly-cell--actions" data-label="Acciones">
                      <div className="admin-viajes-actions">
                        <DashboardAction variant="secondary" compact
                          type="button"
                          className="admin-viajes-btn admin-viajes-btn--view"
                          onClick={() => abrirDetalle(viaje.id_viaje)}
                        >
                          <FaEye />
                          Ver
                        </DashboardAction>

                        {puedeCancelarse(viaje.estado) && (
                          <DashboardAction variant="danger" compact
                            type="button"
                            className="admin-viajes-btn admin-viajes-btn--cancel"
                            onClick={() => abrirCancelar(viaje)}
                          >
                            <FaTimesCircle />
                            Cancelar
                          </DashboardAction>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </article>

      {viajeDetalle && (
        <div className="admin-viajes-modal-backdrop">
          <div className="admin-viajes-modal">
            <div className="admin-viajes-modal__header">
              <h2>Detalle del viaje #{viajeDetalle.id_viaje}</h2>
              <DashboardAction variant="primary" type="button" onClick={cerrarModales}>
                x
              </DashboardAction>
            </div>

            <div className="admin-viajes-detail-grid">
              <div>
                <span>
                  <FaMapMarkerAlt /> Origen
                </span>
                <strong>{viajeDetalle.origen}</strong>
              </div>

              <div>
                <span>
                  <FaMapMarkerAlt /> Destino
                </span>
                <strong>{viajeDetalle.destino}</strong>
              </div>

              <div>
                <span>Fecha salida</span>
                <strong>{formatearFecha(viajeDetalle.fecha_salida)}</strong>
              </div>

              <div>
                <span>Llegada estimada</span>
                <strong>{formatearFecha(viajeDetalle.fecha_llegada)}</strong>
              </div><div><span>Regreso real (QR)</span><strong>{regresoReal(viajeDetalle)}</strong></div>

              <div>
                <span>
                  <FaUser /> Chofer
                </span>
                <strong>{viajeDetalle.chofer_nombre || "Chofer no encontrado"}</strong>
              </div>

              <div>
                <span>
                  <FaTruck /> Camión
                </span>
                <strong>{viajeDetalle.camion_nombre || "Camión no encontrado"}</strong>
              </div>

              <div>
                <span>Operador</span>
                <strong>
                  {viajeDetalle.operador_nombre || "Operador no encontrado"}
                </strong>
              </div>

              <div>
                <span>Recorrido</span>
                <strong>{viajeDetalle.recorrido} km</strong>
              </div>
            </div>

            <div className="admin-viajes-tiempo"><TiempoViajeDetalle tiempo={viajeDetalle.tiempo_viaje} /></div>

            <div className="admin-viajes-cargas"><CargasViajeDetalle idViaje={viajeDetalle.id_viaje} /></div>
            <div className="admin-viajes-cargas"><HistorialViaje idViaje={viajeDetalle.id_viaje} /></div>

            <div className="admin-viajes-observaciones">
              <span>Observaciones</span>
              <p>{viajeDetalle.observaciones || "Sin observaciones"}</p>
            </div>

            <div className="admin-viajes-modal__footer">
              <DashboardAction variant="secondary"
                type="button"
                className="admin-viajes-btn admin-viajes-btn--secondary"
                onClick={cerrarModales}
              >
                Cerrar
              </DashboardAction>
            </div>
          </div>
        </div>
      )}

      {viajeCancelar && (
        <div className="admin-viajes-modal-backdrop">
          <div className="admin-viajes-modal">
            <div className="admin-viajes-modal__header">
              <h2>Cancelar viaje #{viajeCancelar.id_viaje}</h2>
              <DashboardAction variant="primary" type="button" disabled={guardando} onClick={cerrarModales}>
                x
              </DashboardAction>
            </div>

            <FormMessage variant="warning" announce={false}>
              Esta acción cambiará el estado del viaje a cancelado. Ingresá el
              motivo para dejarlo registrado en observaciones.
            </FormMessage>

            {errorCancelacion && <FormMessage variant="error">{errorCancelacion}</FormMessage>}

            <label className="admin-viajes-field">
              <span>Motivo de cancelación</span>
              <textarea
                disabled={guardando}
                value={motivoCancelacion}
                maxLength={181}
                onChange={(e) => setMotivoCancelacion(e.target.value)}
                placeholder="Ej: El camión tuvo una falla mecánica"
                rows="4"
              />
            </label>

            <div className="admin-viajes-modal__footer">
              <DashboardAction variant="secondary"
                type="button"
                className="admin-viajes-btn admin-viajes-btn--secondary"
                onClick={cerrarModales}
                disabled={guardando}
              >
                Volver
              </DashboardAction>

              <DashboardAction variant="danger"
                type="button"
                className="admin-viajes-btn admin-viajes-btn--cancel"
                onClick={prepararCancelacion}
                disabled={guardando}
              >
                {guardando ? "Cancelando..." : "Continuar"}
              </DashboardAction>
            </div>
          </div>
        </div>
      )}
      {confirmacionCancelacion && <ConfirmarAccionModal
        titulo={`Cancelar viaje #${confirmacionCancelacion.viaje.id_viaje}`}
        textoConfirmar="Sí, cancelar viaje"
        descripcion={<>¿Estás seguro de que querés cancelar el viaje <strong>#{confirmacionCancelacion.viaje.id_viaje}</strong>?</>}
        identidad={<span>{confirmacionCancelacion.viaje.origen} → {confirmacionCancelacion.viaje.destino}</span>}
        detalle={<>El viaje quedará cancelado y se notificará a los administradores. Motivo: <strong>{confirmacionCancelacion.motivo}</strong></>}
        icono={<FaTimesCircle aria-hidden="true" />}
        onClose={cerrarConfirmacionCancelacion}
        onConfirm={cancelarViaje}
      />}
    </section>
  );
}

export default AdminViajesPage;
