import PaginacionTabla from "../components/PaginacionTabla";
import useTablaPaginada from "../hooks/useTablaPaginada";
import DashboardAction from "../components/DashboardAction";
import StatusBadge from "../components/StatusBadge";
import FormMessage from "../components/FormMessage";
import ConfirmarAccionModal from "../components/ConfirmarAccionModal";
import { useCallback, useEffect, useState } from "react";
import { FaTruck } from "react-icons/fa";
import { fetchConToken } from "../utils/fetchConToken";
import DetalleCamionModal from "../components/DetalleCamionModal";
import NuevoCamionModal from "../components/NuevoCamionModal";
import EditarCamionModal from "../components/EditarCamionModal";
import "./AdminCamionesPage.css";

function AdminCamionesPage() {
    const [confirmacionEstado, setConfirmacionEstado] = useState(null);
    const cerrarConfirmacionEstado = useCallback(() => setConfirmacionEstado(null), []);
    const [camiones, setCamiones] = useState([]);
    const [cargandoCamiones, setCargandoCamiones] = useState(true);
    const [errorCamiones, setErrorCamiones] = useState("");

    const [camionDetalle, setCamionDetalle] = useState(null);

    const [mostrarModalNuevo, setMostrarModalNuevo] = useState(false);
    const [errorNuevo, setErrorNuevo] = useState("");

    const [camionEditando, setCamionEditando] = useState(null);
    const [errorEditar, setErrorEditar] = useState("");

    const [busqueda, setBusqueda] = useState("");
    const [filtroEstado, setFiltroEstado] = useState("todos");

    const [formNuevo, setFormNuevo] = useState({
        matricula: "",
        marca: "",
        modelo: "",
        capacidad_carga: "",
        estado: "disponible",
        nroTanque: "",
    });

    const [formEditar, setFormEditar] = useState({
        matricula: "",
        marca: "",
        modelo: "",
        capacidad_carga: "",
        estado: "",
        nroTanque: "",
    });

    const cargarCamiones = async () => {
        try {
            setCargandoCamiones(true);
            setErrorCamiones("");

            const resultado = await fetchConToken(
                `${import.meta.env.VITE_API_URL || "http://localhost:5000"}/api/admin/camiones`,
                { method: "GET" }
            );

            if (!resultado) return;

            const { respuesta, data } = resultado;

            if (!respuesta.ok) {
                throw new Error(data.mensaje || data.msg || "Error al cargar camiones");
            }

            setCamiones(data.camiones || []);
        } catch (error) {
            setErrorCamiones(error.message);
            setCamiones([]);
        } finally {
            setCargandoCamiones(false);
        }
    };

    useEffect(() => {
        const tarea = window.setTimeout(cargarCamiones, 0);
        return () => window.clearTimeout(tarea);
    }, []);

    const abrirDetalleCamion = (camion) => {
        setCamionDetalle(camion);
    };

    const cerrarDetalleCamion = () => {
        setCamionDetalle(null);
    };

    const abrirNuevoCamion = () => {
        setMostrarModalNuevo(true);
        setErrorNuevo("");
        setErrorCamiones("");
    };

    const cerrarNuevoCamion = () => {
        setMostrarModalNuevo(false);
        setErrorNuevo("");

        setFormNuevo({
            matricula: "",
            marca: "",
            modelo: "",
            capacidad_carga: "",
            estado: "disponible",
            nroTanque: "",
        });
    };

    const handleNuevoChange = (e) => {
        setFormNuevo({
            ...formNuevo,
            [e.target.name]: e.target.value,
        });
    };

    const guardarNuevoCamion = async (e) => {
        e.preventDefault();

        try {
            setErrorNuevo("");
            setErrorCamiones("");

            const datosCamion = {
                ...formNuevo,
                capacidad_carga: Number(formNuevo.capacidad_carga),
                nroTanque: Number(formNuevo.nroTanque),
            };

            const resultado = await fetchConToken(
                `${import.meta.env.VITE_API_URL || "http://localhost:5000"}/api/admin/camiones`,
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                    },
                    body: JSON.stringify(datosCamion),
                }
            );

            if (!resultado) return;

            const { respuesta, data } = resultado;

            if (!respuesta.ok) {
                throw new Error(data.mensaje || data.msg || "Error al registrar camión");
            }

            setCamiones((prev) => [...prev, data.camion]);
            tabla.irAPagina(1);
            cerrarNuevoCamion();
        } catch (error) {
            setErrorNuevo(error.message);
        }
    };

    const abrirEditarCamion = (camion) => {
        setCamionEditando(camion);
        setErrorEditar("");
        setErrorCamiones("");

        setFormEditar({
            matricula: camion.matricula || "",
            marca: camion.marca || "",
            modelo: camion.modelo || "",
            capacidad_carga: camion.capacidad_carga || "",
            estado: camion.estado || "disponible",
            nroTanque: camion.nroTanque || "",
        });
    };

    const cerrarEditarCamion = () => {
        setCamionEditando(null);
        setErrorEditar("");

        setFormEditar({
            matricula: "",
            marca: "",
            modelo: "",
            capacidad_carga: "",
            estado: "",
            nroTanque: "",
        });
    };

    const handleEditarChange = (e) => {
        setFormEditar({
            ...formEditar,
            [e.target.name]: e.target.value,
        });
    };

    const guardarCambiosCamion = async (camion, formulario) => {
        setErrorEditar(""); setErrorCamiones("");
        const datosCamion = { ...formulario, capacidad_carga: Number(formulario.capacidad_carga), nroTanque: Number(formulario.nroTanque) };
        const resultado = await fetchConToken(
            `${import.meta.env.VITE_API_URL || "http://localhost:5000"}/api/admin/camiones/${camion.id_camion}`,
            { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(datosCamion), signal: AbortSignal.timeout(20000) }
        );
        if (!resultado) throw new Error("La sesión terminó. Volvé a iniciar sesión.");
        const { respuesta, data } = resultado;
        if (!respuesta.ok) throw new Error(data.mensaje || data.msg || "Error al modificar camión");
        setCamiones((prev) => prev.map((actual) => actual.id_camion === camion.id_camion ? data.camion : actual));
        cerrarEditarCamion();
    };

    const guardarEdicionCamion = async (e) => {
        e.preventDefault();
        if (!camionEditando) return;
        if (formEditar.estado !== camionEditando.estado && (formEditar.estado === "inactivo" || camionEditando.estado === "inactivo")) {
            setConfirmacionEstado({ camion: camionEditando, estado: formEditar.estado, formulario: { ...formEditar } });
            return;
        }
        try { await guardarCambiosCamion(camionEditando, formEditar); }
        catch (error) { setErrorEditar(error.message); }
    };

    const cambiarEstadoCamion = async (idCamion, nuevoEstado, confirmarEnModal = false) => {
        try {
            setErrorCamiones("");

            const resultado = await fetchConToken(
                `${import.meta.env.VITE_API_URL || "http://localhost:5000"}/api/admin/camiones/${idCamion}/estado`,
                {
                    method: "PUT",
                    headers: {
                        "Content-Type": "application/json",
                    },
                    body: JSON.stringify({ estado: nuevoEstado }),
                    signal: AbortSignal.timeout(20000),
                }
            );

            if (!resultado) throw new Error("La sesión terminó. Volvé a iniciar sesión.");

            const { respuesta, data } = resultado;

            if (!respuesta.ok) {
                throw new Error(
                    data.mensaje || data.msg || "Error al cambiar estado del camión"
                );
            }

            setCamiones((prev) =>
                prev.map((camion) =>
                    camion.id_camion === idCamion ? data.camion : camion
                )
            );
        } catch (error) {
            if (confirmarEnModal) throw error;
            setErrorCamiones(error.message);
        }
    };

    const camionesFiltrados = camiones.filter((camion) => {
        const textoBusqueda = busqueda.trim().toLowerCase();

        const coincideEstado =
            filtroEstado === "todos" || camion.estado === filtroEstado;

        if (textoBusqueda === "") {
            return coincideEstado;
        }

        const esNumero = !Number.isNaN(Number(textoBusqueda));

        let coincideBusqueda;

        if (esNumero) {
            coincideBusqueda =
                camion.id_camion?.toString() === textoBusqueda ||
                camion.nroTanque?.toString() === textoBusqueda ||
                camion.capacidad_carga?.toString().includes(textoBusqueda);
        } else {
            coincideBusqueda =
                camion.matricula?.toLowerCase().includes(textoBusqueda) ||
                camion.marca?.toLowerCase().includes(textoBusqueda) ||
                camion.modelo?.toLowerCase().includes(textoBusqueda) ||
                camion.estado?.toLowerCase().includes(textoBusqueda);
        }

        return coincideBusqueda && coincideEstado;
    });

    const activando = confirmacionEstado?.estado !== "inactivo";

    const renderAcciones = (camion) => (
        <div className="camiones-actions">
            <DashboardAction action="view" variant="secondary" compact
                type="button"
                className="btn-camion btn-camion--detalle"
                onClick={() => abrirDetalleCamion(camion)}
            >
                Ver detalle
            </DashboardAction>

            <DashboardAction action="edit" variant="warning" compact
                type="button"
                className="btn-camion btn-camion--editar"
                onClick={() => abrirEditarCamion(camion)}
            >
                Editar
            </DashboardAction>

            {camion.estado === "inactivo" ? (
                <DashboardAction action="activate" variant="success" compact
                    type="button"
                    className="btn-camion btn-camion--activar"
                    onClick={() =>
                        setConfirmacionEstado({ camion, estado: camion.reportes_activos > 0 ? "en mantenimiento" : "disponible" })
                    }
                >
                    Activar
                </DashboardAction>
            ) : (
                camion.estado !== "en viaje" && (
                    <DashboardAction action="deactivate" variant="danger" compact
                        type="button"
                        className="btn-camion btn-camion--desactivar"
                        onClick={() => setConfirmacionEstado({ camion, estado: "inactivo" })}
                    >
                        Desactivar
                    </DashboardAction>
                )
            )}
        </div>
    );

    const tabla = useTablaPaginada(camionesFiltrados, { id: "id_camion", filtros: [busqueda, filtroEstado] });

    return (
        <section className="camiones-page">
            <div className="camiones-page__heading trukly-page-heading">
                <div className="camiones-page__heading-text">
                    <span>Administración</span>
                    <h1>Gestión de camiones</h1>
                    <p>Consultá la flota y mantené actualizado el estado de cada camión.</p>
                </div>

                <div className="dashboard-heading-actions">
                    <DashboardAction action="create" variant="primary"
                        type="button"
                        className="btn-nuevo-camion"
                        onClick={abrirNuevoCamion}
                    >
                         Nuevo camión
                    </DashboardAction>
                    <div className="dashboard-heading-icon" aria-hidden="true">
                        <FaTruck />
                    </div>
                </div>
            </div>

            <article className="camiones-card">
                <div className="camiones-card__header">
                    <div>
                        <h2>Camiones registrados</h2>
                        <span>Consultá la flota y su estado actual</span>
                    </div>
                </div>

                <div className="camiones-filtros">
                    <div className="camiones-filtro-busqueda">
                        <label htmlFor="busquedaCamion">Buscar camión</label>
                        <input
                            type="text"
                            id="busquedaCamion"
                            value={busqueda}
                            onChange={(e) => setBusqueda(e.target.value)}
                            placeholder="Buscar por ID, matrícula, marca, modelo..."
                        />
                    </div>

                    <div className="camiones-filtro-select">
                        <label htmlFor="filtroEstadoCamion">Estado</label>
                        <select
                            id="filtroEstadoCamion"
                            value={filtroEstado}
                            onChange={(e) => setFiltroEstado(e.target.value)}
                        >
                            <option value="todos">Todos</option>
                            <option value="disponible">Disponible</option>
                            <option value="en viaje">En viaje</option>
                            <option value="en mantenimiento">En mantenimiento</option>
                            <option value="inactivo">Inactivo</option>
                        </select>
                    </div>
                </div>

                {cargandoCamiones ? (
                    <p className="camiones-feedback">Cargando camiones...</p>
                ) : errorCamiones ? (
                    <FormMessage variant="error">
                        {errorCamiones}
                    </FormMessage>
                ) : camiones.length === 0 ? (
                    <p className="camiones-feedback">No hay camiones registrados.</p>
                ) : camionesFiltrados.length === 0 ? (
                    <p className="camiones-feedback">
                        No se encontraron camiones con esos filtros.
                    </p>
                ) : (
                    <>
                        <div tabIndex={0} role="region" aria-label="Desplazar tabla: Camiones" className="camiones-table-wrap trukly-table-scroll">
                            <table aria-label="Camiones" className="camiones-table trukly-data-table">
                                <thead>
                                    <tr>
                                        <th scope="col">ID</th>
                                        <th scope="col">Matrícula</th>
                                        <th scope="col">Marca</th>
                                        <th scope="col">Modelo</th>
                                        <th scope="col">Capacidad</th>
                                        <th scope="col">Estado</th>
                                        <th scope="col">Nro. tanque</th>
                                        <th scope="col">Acciones</th>
                                    </tr>
                                </thead>

                                <tbody>
                                    {tabla.filas.map((camion) => (
                                        <tr key={camion.id_camion}>
                                            <td>#{camion.id_camion}</td>
                                            <td>{camion.matricula}</td>
                                            <td>{camion.marca}</td>
                                            <td>{camion.modelo}</td>
                                            <td>{camion.capacidad_carga} kg</td>
                                            <td>
                                                <StatusBadge state={camion.estado} />
                                            </td>
                                            <td>{camion.nroTanque}</td>
                                            <td className="trukly-cell--actions">{renderAcciones(camion)}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>

                        <div className="camiones-cards-mobile">
                            {tabla.filas.map((camion) => (
                                <div key={camion.id_camion} className="camion-card-mobile">
                                    <div className="camion-card-mobile__header">
                                        <div>
                                            <p className="camion-card-mobile__titulo">
                                                {camion.marca} {camion.modelo}
                                            </p>

                                            <p className="camion-card-mobile__subtitulo">
                                                #{camion.id_camion} · {camion.matricula}
                                            </p>
                                        </div>

                                        <StatusBadge state={camion.estado} />
                                    </div>

                                    <div className="camion-card-mobile__body">
                                        <div className="camion-card-mobile__field">
                                            <span>Capacidad</span>
                                            <p>{camion.capacidad_carga} kg</p>
                                        </div>

                                        <div className="camion-card-mobile__field">
                                            <span>Nro. tanque</span>
                                            <p>{camion.nroTanque}</p>
                                        </div>
                                    </div>

                                    <div className="camion-card-mobile__actions">
                                        {renderAcciones(camion)}
                                    </div>
                                </div>
                            ))}
                        </div>
                    </>
                )}
                {!(cargandoCamiones || errorCamiones) && <PaginacionTabla tabla={tabla} nombre="camiones" />}
            </article>

            {camionDetalle && (
                <DetalleCamionModal
                    camion={camionDetalle}
                    onClose={cerrarDetalleCamion}
                />
            )}

            {mostrarModalNuevo && (
                <NuevoCamionModal
                    formNuevo={formNuevo}
                    errorNuevo={errorNuevo}
                    onChange={handleNuevoChange}
                    onSubmit={guardarNuevoCamion}
                    onClose={cerrarNuevoCamion}
                />
            )}

            {camionEditando && (
                <EditarCamionModal
                    camionEditando={camionEditando}
                    formEditar={formEditar}
                    errorEditar={errorEditar}
                    onChange={handleEditarChange}
                    onSubmit={guardarEdicionCamion}
                    onClose={cerrarEditarCamion}
                />
            )}
            {confirmacionEstado && <ConfirmarAccionModal
                titulo={activando ? "Activar camión" : "Desactivar camión"} textoConfirmar={activando ? "Activar camión" : "Desactivar camión"}
                peligro={!activando}
                descripcion={<>¿Estás seguro de que querés {activando ? "activar" : "desactivar"} el camión <strong>{confirmacionEstado.camion.matricula}</strong>?</>}
                identidad={<span>{confirmacionEstado.camion.marca} {confirmacionEstado.camion.modelo}</span>}
                detalle={activando
                    ? confirmacionEstado.estado === "en mantenimiento"
                        ? "El camión volverá a estar activo, pero permanecerá en mantenimiento por sus reportes pendientes. No estará disponible para nuevos viajes hasta resolverlos."
                        : "El camión volverá a estar disponible para asignarle nuevos viajes."
                    : "El camión quedará inactivo y no estará disponible para asignarle nuevos viajes. Podrás volver a activarlo cuando corresponda."}
                icono={<FaTruck aria-hidden="true" />}
                onClose={cerrarConfirmacionEstado}
                onConfirm={() => confirmacionEstado.formulario
                    ? guardarCambiosCamion(confirmacionEstado.camion, confirmacionEstado.formulario)
                    : cambiarEstadoCamion(confirmacionEstado.camion.id_camion, confirmacionEstado.estado, true)}
            />}
        </section>
    );
}

export default AdminCamionesPage;
