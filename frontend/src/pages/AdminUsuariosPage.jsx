import PaginacionTabla from "../components/PaginacionTabla";
import useTablaPaginada from "../hooks/useTablaPaginada";
import DashboardAction from "../components/DashboardAction";
import StatusBadge from "../components/StatusBadge";
import FormMessage from "../components/FormMessage";
import ConfirmarEstadoUsuarioModal from "../components/ConfirmarEstadoUsuarioModal";
import { useCallback, useEffect, useState } from "react";
import { FaUsers } from "react-icons/fa";
import { sendPasswordResetEmail } from "firebase/auth";
import { fetchConToken } from "../utils/fetchConToken";
import NuevoUsuarioModal from "../components/NuevoUsuarioModal";
import EditarUsuarioModal from "../components/EditarUsuarioModal";
import DetalleUsuarioModal from "../components/DetalleUsuarioModal";
import { auth } from "../firebase";
import { obtenerMensajeAuth } from "../utils/authErrors";
import "./AdminUsuariosPage.css";

function AdminUsuariosPage() {
    const [confirmacionEstado, setConfirmacionEstado] = useState(null);
    const cerrarConfirmacionEstado = useCallback(() => setConfirmacionEstado(null), []);
    const [usuarios, setUsuarios] = useState([]);
    const [cargandoUsuarios, setCargandoUsuarios] = useState(true);
    const [errorUsuarios, setErrorUsuarios] = useState("");
    const [mensajeUsuarios, setMensajeUsuarios] = useState("");

    const [usuarioEditando, setUsuarioEditando] = useState(null);
    const [errorEditar, setErrorEditar] = useState("");

    const [mostrarModalNuevo, setMostrarModalNuevo] = useState(false);
    const [errorNuevo, setErrorNuevo] = useState("");

    const [usuarioDetalle, setUsuarioDetalle] = useState(null);

    const [busqueda, setBusqueda] = useState("");
    const [filtroRol, setFiltroRol] = useState("todos");
    const [filtroEstado, setFiltroEstado] = useState("todos");

    const [formEditar, setFormEditar] = useState({
        username: "",
        email: "",
        nombre: "",
        apellido: "",
        estado: "",
        legajo: "",
        licencia: "",
        vencimientoLicencia: "",
        especialidad: "",
        sector: "",
    });

    const [formNuevo, setFormNuevo] = useState({
        username: "",
        email: "",
        nombre: "",
        apellido: "",
        estado: "activo",
        rol: "admin",
        legajo: "",
        licencia: "",
        vencimientoLicencia: "",
        especialidad: "",
        sector: "",
    });

    const cargarUsuarios = async () => {
        try {
            setCargandoUsuarios(true);
            setErrorUsuarios("");

            const resultado = await fetchConToken(
                `${import.meta.env.VITE_API_URL || "http://localhost:5000"}/api/admin/usuarios`,
                { method: "GET" }
            );

            if (!resultado) return;

            const { respuesta, data } = resultado;

            if (!respuesta.ok) {
                throw new Error(data.mensaje || data.msg || "Error al cargar usuarios");
            }

            setUsuarios(data.usuarios || []);
        } catch (error) {
            setErrorUsuarios(error.message);
            setUsuarios([]);
        } finally {
            setCargandoUsuarios(false);
        }
    };

    const confirmarCambioEstado = async () => {
        const cambio = confirmacionEstado;
        if (!cambio) return;
        if (cambio.form) {
            await guardarCambiosUsuario(cambio.usuario, cambio.form);
            return;
        }
        setMensajeUsuarios("");
        setErrorUsuarios("");
        const accion = cambio.estado === "activo" ? "activar" : "desactivar";
        const resultado = await fetchConToken(
            `${import.meta.env.VITE_API_URL || "http://localhost:5000"}/api/admin/usuarios/${cambio.usuario.id_usuario}/${accion}`,
            { method: "PUT", signal: AbortSignal.timeout(20000) }
        );
        if (!resultado) throw new Error("La sesión terminó. Volvé a iniciar sesión.");
        const { respuesta, data } = resultado;
        if (!respuesta.ok) throw new Error(data.mensaje || data.msg || "No se pudo cambiar el estado del usuario");
        setUsuarios((prev) => prev.map((usuario) => usuario.id_usuario === cambio.usuario.id_usuario
            ? { ...usuario, ...(data.usuario || { estado: cambio.estado }) } : usuario));
        setMensajeUsuarios(data.mensaje || "Estado del usuario actualizado correctamente");
    };

    const abrirDetalleUsuario = (usuario) => {
        setUsuarioDetalle(usuario);
        setMensajeUsuarios("");
        setErrorUsuarios("");
    };

    const cerrarDetalleUsuario = () => {
        setUsuarioDetalle(null);
    };

    const abrirEditarUsuario = (usuario) => {
        setUsuarioEditando(usuario);
        setMensajeUsuarios("");
        setErrorUsuarios("");
        setErrorEditar("");

        setFormEditar({
            username: usuario.username || "",
            email: usuario.email || "",
            nombre: usuario.nombre || "",
            apellido: usuario.apellido || "",
            estado: usuario.estado || "",
            legajo: usuario.legajo || "",
            licencia: usuario.licencia || "",
            vencimientoLicencia: usuario.vencimientoLicencia || "",
            especialidad: usuario.especialidad || "",
            sector: usuario.sector || "",
        });
    };

    const cerrarEditarUsuario = () => {
        setUsuarioEditando(null);
        setErrorEditar("");

        setFormEditar({
            username: "",
            email: "",
            nombre: "",
            apellido: "",
            estado: "",
            legajo: "",
            licencia: "",
            vencimientoLicencia: "",
            especialidad: "",
            sector: "",
        });
    };

    const handleEditarChange = (e) => {
        setFormEditar({
            ...formEditar,
            [e.target.name]: e.target.value,
        });
    };

    const guardarCambiosUsuario = async (usuario, formulario) => {
        setMensajeUsuarios(""); setErrorUsuarios(""); setErrorEditar("");
        const resultado = await fetchConToken(
            `${import.meta.env.VITE_API_URL || "http://localhost:5000"}/api/admin/usuarios/${usuario.id_usuario}`,
            { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(formulario), signal: AbortSignal.timeout(20000) }
        );
        if (!resultado) throw new Error("La sesión terminó. Volvé a iniciar sesión.");
        const { respuesta, data } = resultado;
        if (!respuesta.ok) throw new Error(data.mensaje || data.msg || "Error al modificar usuario");
        setUsuarios((prev) => prev.map((actual) => actual.id_usuario === usuario.id_usuario
            ? { ...actual, ...formulario, ...(data.usuario || {}) } : actual));
        setMensajeUsuarios(data.mensaje || "Usuario modificado correctamente");
        cerrarEditarUsuario();
    };

    const guardarEdicionUsuario = async (e) => {
        e.preventDefault();
        if (!usuarioEditando) return;
        if (formEditar.estado !== usuarioEditando.estado) {
            setConfirmacionEstado({ usuario: usuarioEditando, estado: formEditar.estado, form: { ...formEditar } });
            return;
        }
        try { await guardarCambiosUsuario(usuarioEditando, formEditar); }
        catch (error) { setErrorEditar(error.message); }
    };

    const abrirNuevoUsuario = () => {
        setMostrarModalNuevo(true);
        setErrorNuevo("");
        setMensajeUsuarios("");
        setErrorUsuarios("");
    };

    const cerrarNuevoUsuario = () => {
        setMostrarModalNuevo(false);
        setErrorNuevo("");

        setFormNuevo({
            username: "",
            email: "",
            nombre: "",
            apellido: "",
            estado: "activo",
            rol: "admin",
            legajo: "",
            licencia: "",
            vencimientoLicencia: "",
            especialidad: "",
            sector: "",
        });
    };

    const handleNuevoChange = (e) => {
        setFormNuevo({
            ...formNuevo,
            [e.target.name]: e.target.value,
        });
    };

    const guardarNuevoUsuario = async (e) => {
        e.preventDefault();

        try {
            setErrorNuevo("");
            setMensajeUsuarios("");
            setErrorUsuarios("");

            const resultado = await fetchConToken(
                `${import.meta.env.VITE_API_URL || "http://localhost:5000"}/api/admin/usuarios`,
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                    },
                    body: JSON.stringify(formNuevo),
                }
            );

            if (!resultado) return;

            const { respuesta, data } = resultado;

            if (!respuesta.ok) {
                throw new Error(data.mensaje || data.msg || "Error al registrar usuario");
            }

            setUsuarios((prev) => [...prev, data.usuario]);
            tabla.irAPagina(1);
            setMensajeUsuarios(data.mensaje || "Usuario registrado correctamente");
            cerrarNuevoUsuario();
        } catch (error) {
            setErrorNuevo(error.message);
        }
    };

    const enviarAcceso = async (usuario) => {
        try {
            setMensajeUsuarios("");
            setErrorUsuarios("");

            const resultado = await fetchConToken(
                `${import.meta.env.VITE_API_URL || "http://localhost:5000"}/api/admin/usuarios/${usuario.id_usuario}/preparar-acceso`,
                { method: "POST" }
            );

            if (!resultado) return;

            const { respuesta, data } = resultado;

            if (!respuesta.ok) {
                throw new Error(data.mensaje || data.msg || "Error al preparar acceso");
            }

            await sendPasswordResetEmail(auth, data.email);

            setUsuarios((prev) =>
                prev.map((u) =>
                    u.id_usuario === usuario.id_usuario ? data.usuario : u
                )
            );

            setMensajeUsuarios(`Acceso enviado a ${data.email}`);
        } catch (error) {
            setErrorUsuarios(
                obtenerMensajeAuth(error, "No se pudo enviar el acceso")
            );
        }
    };

    useEffect(() => {
        const tarea = window.setTimeout(cargarUsuarios, 0);
        return () => window.clearTimeout(tarea);
    }, []);

    const getDetalle = (usuario) => {
        if (usuario.rol === "chofer") return `Licencia: ${usuario.licencia || "-"}`;
        if (usuario.rol === "mecanico") return `Especialidad: ${usuario.especialidad || "-"}`;
        if (usuario.rol === "operador") return `Sector: ${usuario.sector || "-"}`;
        if (usuario.rol === "admin") return `Legajo: ${usuario.legajo || "-"}`;
        return "-";
    };

    const renderAcciones = (usuario) => (
        <div className="acciones-group">
            <DashboardAction action="view" variant="secondary" compact
                type="button"
                className="btn-accion btn-accion--detalle"
                onClick={() => abrirDetalleUsuario(usuario)}
            >
                Ver detalle
            </DashboardAction>

            {(usuario.estado === "pendiente" || usuario.estado === "inactivo") && (
                <DashboardAction action="activate" variant="success" compact
                    type="button"
                    className="btn-accion btn-accion--activar"
                    onClick={() => setConfirmacionEstado({ usuario, estado: "activo" })}
                >
                    Activar
                </DashboardAction>
            )}

            {usuario.estado === "activo" && (
                <DashboardAction action="deactivate" variant="danger" compact
                    type="button"
                    className="btn-accion btn-accion--desactivar"
                    onClick={() => setConfirmacionEstado({ usuario, estado: "inactivo" })}
                >
                    Desactivar
                </DashboardAction>
            )}

            <DashboardAction action="edit" variant="warning" compact
                type="button"
                className="btn-accion btn-accion--editar"
                onClick={() => abrirEditarUsuario(usuario)}
            >
                Editar
            </DashboardAction>

            {!usuario.google_autorizado && (
                <DashboardAction action="send" variant="primary" compact type="button" className="btn-accion btn-accion--acceso" onClick={() => enviarAcceso(usuario)}>
                    Enviar acceso
                </DashboardAction>
            )}
        </div>
    );

    const usuariosFiltrados = usuarios.filter((usuario) => {
        const textoBusqueda = busqueda.toLowerCase();

        const coincideBusqueda =
            usuario.id_usuario?.toString().includes(textoBusqueda) ||
            usuario.username?.toLowerCase().includes(textoBusqueda) ||
            usuario.email?.toLowerCase().includes(textoBusqueda) ||
            usuario.nombre?.toLowerCase().includes(textoBusqueda) ||
            usuario.apellido?.toLowerCase().includes(textoBusqueda) ||
            usuario.rol?.toLowerCase().includes(textoBusqueda) ||
            usuario.estado?.toLowerCase().includes(textoBusqueda);

        const coincideRol = filtroRol === "todos" || usuario.rol === filtroRol;

        const coincideEstado =
            filtroEstado === "todos" || usuario.estado === filtroEstado;

        return coincideBusqueda && coincideRol && coincideEstado;
    });

    const tabla = useTablaPaginada(usuariosFiltrados, { id: "id_usuario", filtros: [busqueda, filtroRol, filtroEstado] });

    return (
        <section className="usuarios-page">
            <div className="usuarios-page__heading trukly-page-heading">
                <div className="usuarios-page__heading-text">
                    <span>Administración</span>
                    <h1>Gestión de usuarios</h1>
                    <p>Administrá las cuentas, los roles y el acceso de cada integrante.</p>
                </div>

                <div className="dashboard-heading-actions">
                    <DashboardAction action="create" variant="primary"
                        type="button"
                        className="btn-nuevo-usuario"
                        onClick={abrirNuevoUsuario}
                    >
                         Nuevo usuario
                    </DashboardAction>
                    <div className="dashboard-heading-icon" aria-hidden="true">
                        <FaUsers />
                    </div>
                </div>
            </div>

            <article className="usuarios-card">
                <div className="usuarios-card__header">
                    <h2>Usuarios del sistema</h2>
                    <span>Administrá cuentas y roles</span>
                </div>

                <div className="usuarios-filtros">
                    <div className="usuarios-filtro-busqueda">
                        <label htmlFor="busqueda">Buscar usuario</label>
                        <input
                            type="text"
                            id="busqueda"
                            value={busqueda}
                            onChange={(e) => setBusqueda(e.target.value)}
                            placeholder="Buscar por ID, usuario, email, nombre..."
                        />
                    </div>

                    <div className="usuarios-filtro-select">
                        <label htmlFor="filtroRol">Rol</label>
                        <select
                            id="filtroRol"
                            value={filtroRol}
                            onChange={(e) => setFiltroRol(e.target.value)}
                        >
                            <option value="todos">Todos</option>
                            <option value="admin">Admin</option>
                            <option value="chofer">Chofer</option>
                            <option value="mecanico">Mecánico</option>
                            <option value="operador">Operador</option>
                        </select>
                    </div>

                    <div className="usuarios-filtro-select">
                        <label htmlFor="filtroEstado">Estado</label>
                        <select
                            id="filtroEstado"
                            value={filtroEstado}
                            onChange={(e) => setFiltroEstado(e.target.value)}
                        >
                            <option value="todos">Todos</option>
                            <option value="activo">Activo</option>
                            <option value="pendiente">Pendiente</option>
                            <option value="inactivo">Inactivo</option>
                        </select>
                    </div>
                </div>

                {mensajeUsuarios && (
                    <FormMessage variant="success">
                        {mensajeUsuarios}
                    </FormMessage>
                )}

                {cargandoUsuarios ? (
                    <p className="usuarios-feedback usuarios-feedback--loading">
                        Cargando usuarios...
                    </p>
                ) : errorUsuarios ? (
                    <FormMessage variant="error">
                        {errorUsuarios}
                    </FormMessage>
                ) : usuarios.length === 0 ? (
                    <p className="usuarios-feedback usuarios-feedback--loading">
                        No hay usuarios registrados.
                    </p>
                ) : usuariosFiltrados.length === 0 ? (
                    <p className="usuarios-feedback usuarios-feedback--loading">
                        No se encontraron usuarios con esos filtros.
                    </p>
                ) : (
                    <>
                        <div tabIndex={0} role="region" aria-label="Desplazar tabla: Usuarios" className="usuarios-table-wrap trukly-table-scroll">
                            <table aria-label="Usuarios" className="usuarios-table trukly-data-table">
                                <thead>
                                    <tr>
                                        <th scope="col">ID</th>
                                        <th scope="col">Usuario</th>
                                        <th scope="col">Email</th>
                                        <th scope="col">Nombre</th>
                                        <th scope="col">Apellido</th>
                                        <th scope="col">Rol</th>
                                        <th scope="col">Estado</th>
                                        <th scope="col">Detalle</th>
                                        <th scope="col">Acciones</th>
                                    </tr>
                                </thead>

                                <tbody>
                                    {tabla.filas.map((usuario) => (
                                        <tr key={usuario.id_usuario}>
                                            <td>#{usuario.id_usuario}</td>
                                            <td>{usuario.username}</td>
                                            <td>{usuario.email || "-"}</td>
                                            <td>{usuario.nombre}</td>
                                            <td>{usuario.apellido}</td>
                                            <td>{usuario.rol}</td>
                                            <td>
                                                <StatusBadge state={usuario.estado} />
                                            </td>
                                            <td>{getDetalle(usuario)}</td>
                                            <td className="usuarios-table__acciones trukly-cell--actions">
                                                {renderAcciones(usuario)}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>

                        <div className="usuarios-cards-mobile">
                            {tabla.filas.map((usuario) => (
                                <div key={usuario.id_usuario} className="usuario-card-mobile">
                                    <div className="usuario-card-mobile__header">
                                        <div>
                                            <p className="usuario-card-mobile__nombre">
                                                {usuario.nombre} {usuario.apellido}
                                            </p>
                                            <p className="usuario-card-mobile__username">
                                                #{usuario.id_usuario} · @{usuario.username}
                                            </p>
                                        </div>

                                        <StatusBadge state={usuario.estado} />
                                    </div>

                                    <div className="usuario-card-mobile__body">
                                        <div className="usuario-card-mobile__field">
                                            <span>Email</span>
                                            <p>{usuario.email || "-"}</p>
                                        </div>

                                        <div className="usuario-card-mobile__field">
                                            <span>Rol</span>
                                            <p>{usuario.rol}</p>
                                        </div>

                                        <div className="usuario-card-mobile__field">
                                            <span>Detalle</span>
                                            <p>{getDetalle(usuario)}</p>
                                        </div>
                                    </div>

                                    <div className="usuario-card-mobile__actions">
                                        {renderAcciones(usuario)}
                                    </div>
                                </div>
                            ))}
                        </div>
                    </>
                )}
                {!(cargandoUsuarios || errorUsuarios) && <PaginacionTabla tabla={tabla} nombre="usuarios" />}
            </article>

            {mostrarModalNuevo && (
                <NuevoUsuarioModal
                    formNuevo={formNuevo}
                    errorNuevo={errorNuevo}
                    onChange={handleNuevoChange}
                    onSubmit={guardarNuevoUsuario}
                    onClose={cerrarNuevoUsuario}
                />
            )}

            {usuarioEditando && (
                <EditarUsuarioModal
                    usuarioEditando={usuarioEditando}
                    formEditar={formEditar}
                    errorEditar={errorEditar}
                    onChange={handleEditarChange}
                    onSubmit={guardarEdicionUsuario}
                    onClose={cerrarEditarUsuario}
                />
            )}

            {usuarioDetalle && (
                <DetalleUsuarioModal
                    usuario={usuarioDetalle}
                    onClose={cerrarDetalleUsuario}
                />
            )}
            {confirmacionEstado && <ConfirmarEstadoUsuarioModal
                usuario={confirmacionEstado.usuario}
                estadoDestino={confirmacionEstado.estado}
                onConfirm={confirmarCambioEstado}
                onClose={cerrarConfirmacionEstado}
            />}
        </section>
    );
}

export default AdminUsuariosPage;
