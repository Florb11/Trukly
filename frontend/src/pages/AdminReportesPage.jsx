import PaginacionTabla from "../components/PaginacionTabla";
import useTablaPaginada from "../hooks/useTablaPaginada";
import DashboardAction from "../components/DashboardAction";
import StatusBadge from "../components/StatusBadge";
import FormMessage from "../components/FormMessage";
import ConfirmarAccionModal from "../components/ConfirmarAccionModal";
import { useSearchParams } from "react-router-dom";
import { useCallback, useEffect, useRef, useState } from "react";
import { FaClipboardList } from "react-icons/fa";
import { fetchConToken } from "../utils/fetchConToken";
import { formatearHorarioReporte } from "../utils/fechaOperativa";
import DetalleReporteModal from "../components/DetalleReporteModal";
import CambiarEstadoReporteModal from "../components/CambiarEstadoReporteModal";
import "./AdminReportesPage.css";

function AdminReportesPage() {
    const [parametros, setParametros] = useSearchParams();
    const idReporteEnlace = parametros.get("reporte");
    const [reportes, setReportes] = useState([]);
    const [cargandoReportes, setCargandoReportes] = useState(true);
    const [errorReportes, setErrorReportes] = useState("");

    const [busqueda, setBusqueda] = useState("");
    const [filtroEstado, setFiltroEstado] = useState("todos");

    const [reporteDetalle, setReporteDetalle] = useState(null);

    const [reporteCambiandoEstado, setReporteCambiandoEstado] = useState(null);
    const [nuevoEstado, setNuevoEstado] = useState("");
    const [errorEstado, setErrorEstado] = useState("");
    const [idMecanico, setIdMecanico] = useState("");
    const [motivoCancelacion, setMotivoCancelacion] = useState("");
    const [confirmacionReporte, setConfirmacionReporte] = useState(null);
    const [guardandoEstado, setGuardandoEstado] = useState(false);
    const ocupadoEstado = useRef(false);
    const cerrarConfirmacionReporte = useCallback(() => setConfirmacionReporte(null), []);

    const cargarReportes = async () => {
        try {
            setCargandoReportes(true);
            setErrorReportes("");

            const resultado = await fetchConToken(
                `${import.meta.env.VITE_API_URL || "http://localhost:5000"}/api/reportes`,
                { method: "GET" }
            );

            if (!resultado) return;

            const { respuesta, data } = resultado;

            if (!respuesta.ok) {
                throw new Error(data.mensaje || data.msg || "Error al cargar reportes");
            }

            let reportesCargados = data.reportes || [];
            const faltanNombres = reportesCargados.some((reporte) =>
                !reporte.camion_nombre || !reporte.chofer_nombre ||
                (reporte.Mecanico_Usuario_idUsuario && !reporte.mecanico_nombre)
            );

            if (faltanNombres) {
                const apiUrl = import.meta.env.VITE_API_URL || "http://localhost:5000";
                const resultados = await Promise.all([
                    fetchConToken(`${apiUrl}/api/admin/usuarios`, { method: "GET" }),
                    fetchConToken(`${apiUrl}/api/admin/camiones`, { method: "GET" }),
                ]);
                if (resultados.some((resultado) => !resultado)) return;
                for (const resultado of resultados) {
                    if (!resultado.respuesta.ok) {
                        throw new Error(resultado.data.mensaje || "Error al cargar los nombres de los reportes");
                    }
                }
                const usuarios = new Map(
                    (resultados[0].data.usuarios || []).map((usuario) => [String(usuario.id_usuario), usuario])
                );
                const camiones = new Map(
                    (resultados[1].data.camiones || []).map((camion) => [String(camion.id_camion), camion])
                );
                const nombreUsuario = (id) => {
                    const usuario = usuarios.get(String(id));
                    return usuario ? [usuario.nombre, usuario.apellido].filter(Boolean).join(" ") : null;
                };
                reportesCargados = reportesCargados.map((reporte) => {
                    const camion = camiones.get(String(reporte.Camion_id_camion));
                    return {
                        ...reporte,
                        camion_nombre: reporte.camion_nombre || (camion
                            ? `${camion.marca} ${camion.modelo} (${camion.matricula})` : null),
                        chofer_nombre: reporte.chofer_nombre || nombreUsuario(reporte.Chofer_Usuario_idUsuario),
                        mecanico_nombre: reporte.mecanico_nombre || nombreUsuario(reporte.Mecanico_Usuario_idUsuario),
                    };
                });
            }

            setReportes(reportesCargados);
        } catch (error) {
            setErrorReportes(error.message);
            setReportes([]);
        } finally {
            setCargandoReportes(false);
        }
    };

    useEffect(() => {
        const tarea = window.setTimeout(cargarReportes, 0);
        return () => window.clearTimeout(tarea);
    }, []);

    useEffect(() => {
        if (!idReporteEnlace || cargandoReportes) return;
        const encontrado = reportes.find((reporte) => String(reporte.id_reporte) === idReporteEnlace);
        const tarea = window.setTimeout(() => {
            if (encontrado) setReporteDetalle(encontrado);
            else if (!errorReportes) setErrorReportes("El reporte de la notificación ya no está disponible.");
        }, 0);
        return () => window.clearTimeout(tarea);
    }, [idReporteEnlace, reportes, cargandoReportes, errorReportes]);

    const abrirDetalleReporte = (reporte) => {
        setReporteDetalle(reporte);
    };

    const cerrarDetalleReporte = () => {
        if (idReporteEnlace) {
            const nuevos = new URLSearchParams(parametros);
            nuevos.delete("reporte");
            setParametros(nuevos, { replace: true });
        }
        setReporteDetalle(null);
    };

    const abrirCambiarEstadoReporte = (reporte) => {
        setReporteCambiandoEstado(reporte);
        setIdMecanico(reporte.Mecanico_Usuario_idUsuario ? String(reporte.Mecanico_Usuario_idUsuario) : "");
        setMotivoCancelacion(reporte.estado === "cancelado" ? reporte.motivo_cancelacion || "" : "");
        setNuevoEstado(
            reporte.Mecanico_Usuario_idUsuario && reporte.estado === "pendiente"
                ? "en revision"
                : reporte.estado || "pendiente"
        );
        setErrorEstado("");
        setErrorReportes("");
    };

    const cerrarCambiarEstadoReporte = () => {
        if (ocupadoEstado.current) return;
        setConfirmacionReporte(null);
        setReporteCambiandoEstado(null);
        setNuevoEstado("");
        setErrorEstado("");
    };

    const enviarCambioEstado = async (reporte, cuerpo) => {
        if (ocupadoEstado.current) return;
        ocupadoEstado.current = true; setGuardandoEstado(true); setErrorEstado("");
        try {
            const resultado = await fetchConToken(
                `${import.meta.env.VITE_API_URL || "http://localhost:5000"}/api/reportes/${reporte.id_reporte}/estado`,
                { method: "PUT", body: JSON.stringify(cuerpo), signal: AbortSignal.timeout(20000) }
            );
            if (!resultado) throw new Error("La sesión terminó. Volvé a iniciar sesión.");
            if (!resultado.respuesta.ok) throw new Error(resultado.data.mensaje || "No se pudo cambiar el estado");
            const actualizado = resultado.data.reporte;
            setReportes((prev) => prev.map((r) => r.id_reporte === reporte.id_reporte ? { ...r, ...actualizado } : r));
            setReporteDetalle((prev) => prev?.id_reporte === reporte.id_reporte ? { ...prev, ...actualizado } : prev);
            setReporteCambiandoEstado(null); setConfirmacionReporte(null);
        } finally { ocupadoEstado.current = false; setGuardandoEstado(false); }
    };

    const guardarCambioEstadoReporte = async (e) => {
        e.preventDefault();
        if (!reporteCambiandoEstado || ocupadoEstado.current) return;
        setErrorEstado("");
        if (nuevoEstado === "cancelado") {
            if (!motivoCancelacion.trim()) { setErrorEstado("Ingresá un motivo de cancelación"); return; }
            setConfirmacionReporte({ reporte: reporteCambiandoEstado, cuerpo: { estado: "cancelado", motivo_cancelacion: motivoCancelacion.trim() } });
            return;
        }
        if (nuevoEstado === "en revision" && !idMecanico) { setErrorEstado("Seleccioná un mecánico activo"); return; }
        try { await enviarCambioEstado(reporteCambiandoEstado, { estado: nuevoEstado,
            ...(nuevoEstado === "en revision" ? { Mecanico_Usuario_idUsuario: Number(idMecanico) } : {}) }); }
        catch (error) { setErrorEstado(error.message); }
    };

    const reportesFiltrados = reportes.filter((reporte) => {
        const textoBusqueda = busqueda.trim().toLowerCase();

        const coincideEstado =
            filtroEstado === "todos" || reporte.estado === filtroEstado;

        if (textoBusqueda === "") {
            return coincideEstado;
        }

        const coincideBusqueda =
            reporte.id_reporte?.toString() === textoBusqueda ||
            reporte.descripcion?.toLowerCase().includes(textoBusqueda) ||
            reporte.camion_nombre?.toLowerCase().includes(textoBusqueda) ||
            reporte.chofer_nombre?.toLowerCase().includes(textoBusqueda) ||
            reporte.mecanico_nombre?.toLowerCase().includes(textoBusqueda) ||
            reporte.estado?.toLowerCase().includes(textoBusqueda) ||
            reporte.Camion_id_camion?.toString() === textoBusqueda ||
            reporte.Chofer_Usuario_idUsuario?.toString() === textoBusqueda ||
            reporte.Mecanico_Usuario_idUsuario?.toString() === textoBusqueda;

        return coincideBusqueda && coincideEstado;
    });

    const tabla = useTablaPaginada(reportesFiltrados, { id: "id_reporte", filtros: [busqueda, filtroEstado], fecha: "fecha_hora" });

    return (
        <section className="reportes-page">
            <div className="reportes-page__heading trukly-page-heading">
                <div className="reportes-page__heading-text">
                    <span className="admin-page__label">Administración</span>
                    <h1>Reportes de falla</h1>
                    <p>Revisá las fallas informadas y seguí el estado de cada reporte.</p>
                </div>
                <div className="reportes-page__heading-icon" aria-hidden="true">
                    <FaClipboardList />
                </div>
            </div>

            <article className="reportes-card">
                <div className="reportes-card__header">
                    <div>
                        <h2>Reportes registrados</h2>
                        <span>Consultá las fallas informadas por los choferes</span>
                    </div>
                </div>

                <div className="reportes-filtros">
                    <div className="reportes-filtro-busqueda">
                        <label htmlFor="busquedaReporte">Buscar reporte</label>
                        <input
                            type="text"
                            id="busquedaReporte"
                            value={busqueda}
                            onChange={(e) => setBusqueda(e.target.value)}
                            placeholder="Buscar por ID, descripción, camión, chofer o mecánico..."
                        />
                    </div>

                    <div className="reportes-filtro-select">
                        <label htmlFor="filtroEstadoReporte">Estado</label>
                        <select
                            id="filtroEstadoReporte"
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

                {cargandoReportes ? (
                    <p className="reportes-feedback">Cargando reportes...</p>
                ) : errorReportes ? (
                    <FormMessage variant="error">
                        {errorReportes}
                    </FormMessage>
                ) : reportes.length === 0 ? (
                    <p className="reportes-feedback">No hay reportes registrados.</p>
                ) : reportesFiltrados.length === 0 ? (
                    <p className="reportes-feedback">
                        No se encontraron reportes con esos filtros.
                    </p>
                ) : (
                    <>
                        <div tabIndex={0} role="region" aria-label="Desplazar tabla: Reportes de falla" className="reportes-table-wrap trukly-table-scroll">
                            <table aria-label="Reportes de falla" className="reportes-table trukly-data-table">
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
                                            <td>#{reporte.id_reporte}</td>
                                            <td className="trukly-cell--date">{formatearHorarioReporte(reporte.fecha_hora, true)}</td>
                                            <td className="trukly-cell--description">{reporte.descripcion}</td>
                                            <td>
                                                <StatusBadge state={reporte.estado} />
                                            </td>
                                            <td>{reporte.camion_nombre || "No disponible"}</td>
                                            <td>{reporte.chofer_nombre || "No disponible"}</td>
                                            <td>
                                                {reporte.Mecanico_Usuario_idUsuario
                                                    ? reporte.mecanico_nombre || "No disponible"
                                                    : "Sin asignar"}
                                            </td>
                                            <td className="trukly-cell--actions">
                                                <div className="reportes-actions">
                                                    <DashboardAction action="view" variant="secondary" compact
                                                        type="button"
                                                        className="btn-reporte btn-reporte--detalle"
                                                        onClick={() => abrirDetalleReporte(reporte)}
                                                    >
                                                        Ver detalle
                                                    </DashboardAction>

                                                    <DashboardAction action="manage" variant="primary" compact
                                                        type="button"
                                                        className="btn-reporte btn-reporte--estado" disabled={["cancelado", "resuelto"].includes(reporte.estado)}
                                                        onClick={() => abrirCambiarEstadoReporte(reporte)}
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

                        <div className="reportes-cards-mobile">
                            {tabla.filas.map((reporte) => (
                                <div key={reporte.id_reporte} className="reporte-card-mobile">
                                    <div className="reporte-card-mobile__header">
                                        <div>
                                            <p className="reporte-card-mobile__titulo">
                                                Reporte #{reporte.id_reporte}
                                            </p>

                                            <p className="reporte-card-mobile__subtitulo">
                                                Camión: {reporte.camion_nombre || "No disponible"} · Chofer: {reporte.chofer_nombre || "No disponible"}
                                            </p>
                                        </div>

                                        <StatusBadge state={reporte.estado} />
                                    </div>

                                    <div className="reporte-card-mobile__body">
                                        <div className="reporte-card-mobile__field">
                                            <span>Fecha</span>
                                            <p>{formatearHorarioReporte(reporte.fecha_hora, true)}</p>
                                        </div>

                                        <div className="reporte-card-mobile__field">
                                            <span>Descripción</span>
                                            <p>{reporte.descripcion}</p>
                                        </div>

                                        <div className="reporte-card-mobile__field">
                                            <span>Mecánico</span>
                                            <p>
                                                {reporte.Mecanico_Usuario_idUsuario
                                                    ? reporte.mecanico_nombre || "No disponible"
                                                    : "Sin asignar"}
                                            </p>
                                        </div>
                                    </div>

                                    <div className="reporte-card-mobile__actions">
                                        <DashboardAction action="view" variant="secondary" compact
                                            type="button"
                                            className="btn-reporte btn-reporte--detalle"
                                            onClick={() => abrirDetalleReporte(reporte)}
                                        >
                                            Ver detalle
                                        </DashboardAction>

                                        <DashboardAction action="manage" variant="primary" compact
                                            type="button"
                                            className="btn-reporte btn-reporte--estado" disabled={["cancelado", "resuelto"].includes(reporte.estado)}
                                            onClick={() => abrirCambiarEstadoReporte(reporte)}
                                        >
                                            Gestionar
                                        </DashboardAction>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </>
                )}
                {!(cargandoReportes || errorReportes) && <PaginacionTabla tabla={tabla} nombre="reportes" />}
            </article>

            {reporteDetalle && (
                <DetalleReporteModal
                    reporte={reporteDetalle}
                    onClose={cerrarDetalleReporte}
                />
            )}

            {reporteCambiandoEstado && (
                <CambiarEstadoReporteModal
                    reporte={reporteCambiandoEstado}
                    nuevoEstado={nuevoEstado}
                    idMecanico={idMecanico}
                    onMecanicoChange={setIdMecanico}
                    motivo={motivoCancelacion}
                    onMotivoChange={setMotivoCancelacion}
                    guardando={guardandoEstado}
                    errorEstado={errorEstado}
                    onChange={(e) => setNuevoEstado(e.target.value)}
                    onSubmit={guardarCambioEstadoReporte}
                    onClose={cerrarCambiarEstadoReporte}
                />
            )}
            {confirmacionReporte && <ConfirmarAccionModal
                titulo={`Cancelar reporte #${confirmacionReporte.reporte.id_reporte}`}
                textoConfirmar="Sí, cancelar reporte"
                descripcion={<>¿Estás seguro de que querés cancelar este reporte? <strong>{confirmacionReporte.reporte.descripcion}</strong></>}
                identidad={<span>{confirmacionReporte.reporte.camion_nombre}</span>}
                detalle={<>El reporte quedará cancelado. Motivo: <strong>{confirmacionReporte.cuerpo.motivo_cancelacion}</strong></>}
                icono={<FaClipboardList aria-hidden="true" />}
                onClose={cerrarConfirmacionReporte}
                onConfirm={() => enviarCambioEstado(confirmacionReporte.reporte, confirmacionReporte.cuerpo)}
            />}
        </section>
    );
}

export default AdminReportesPage;
