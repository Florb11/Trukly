import DashboardAction from "./DashboardAction";
import FormMessage from "./FormMessage";
import "./NuevoUsuarioModal.css";
function NuevoUsuarioModal({
    formNuevo,
    errorNuevo,
    onChange,
    onSubmit,
    onClose,
}) {
    return (
        <div className="usuarios-modal-backdrop">
            <div className="usuarios-modal">
                <div className="usuarios-modal__header">
                    <div>
                        <span>Nuevo usuario</span>
                        <h2>Registrar usuario</h2>
                    </div>

                    <button aria-label="Cerrar" type="button" onClick={onClose}>
                        ×
                    </button>
                </div>

                {errorNuevo && (
                    <FormMessage variant="error">
                        {errorNuevo}
                    </FormMessage>
                )}

                <form className="usuarios-form" onSubmit={onSubmit}>
                    <label>
                        Rol
                        <select
                            name="rol"
                            value={formNuevo.rol}
                            onChange={onChange}
                        >
                            <option value="admin">Administrador</option>
                            <option value="chofer">Chofer</option>
                            <option value="mecanico">Mecánico</option>
                            <option value="operador">Operador</option>
                        </select>
                    </label>

                    <label>
                        Usuario
                        <input
                            type="text"
                            name="username"
                            value={formNuevo.username}
                            onChange={onChange}
                        />
                    </label>

                    <label>
                        Email
                        <input
                            type="email"
                            name="email"
                            value={formNuevo.email}
                            onChange={onChange}
                        />
                    </label>

                    <label>
                        Nombre
                        <input
                            type="text"
                            name="nombre"
                  maxLength={100}
                  pattern="[\p{L} ]+"
                  title="Solo letras y espacios, incluidas tildes y ñ. Sin números ni símbolos."
                            value={formNuevo.nombre}
                            onChange={onChange}
                        />
                    </label>

                    <label>
                        Apellido
                        <input
                            type="text"
                            name="apellido"
                  maxLength={100}
                  pattern="[\p{L} ]+"
                  title="Solo letras y espacios, incluidas tildes y ñ. Sin números ni símbolos."
                            value={formNuevo.apellido}
                            onChange={onChange}
                        />
                    </label>

                    <label>
                        Estado
                        <select
                            name="estado"
                            value={formNuevo.estado}
                            onChange={onChange}
                        >
                            <option value="activo">Activo</option>
                            <option value="pendiente">Pendiente</option>
                            <option value="inactivo">Inactivo</option>
                        </select>
                    </label>

                    <label>
                        Legajo
                        <input
                            type="text"
                            name="legajo"
                        maxLength={formNuevo.rol === "chofer" ? 50 : undefined}
                            value={formNuevo.legajo}
                            onChange={onChange}
                        />
                    </label>

                    {formNuevo.rol === "chofer" && (
                        <>
                            <label>
                                Licencia
                                <input
                                    type="text"
                                    name="licencia"
                        maxLength={50}
                                    value={formNuevo.licencia}
                                    onChange={onChange}
                                />
                            </label>

                            <label>
                                Vencimiento licencia
                                <input
                                    type="date"
                                    name="vencimientoLicencia"
                                    value={formNuevo.vencimientoLicencia}
                                    onChange={onChange}
                                />
                            </label>
                        </>
                    )}

                    {formNuevo.rol === "mecanico" && (
                        <label>
                            Especialidad
                            <input
                                type="text"
                                name="especialidad"
                                value={formNuevo.especialidad}
                                onChange={onChange}
                            />
                        </label>
                    )}

                    {formNuevo.rol === "operador" && (
                        <label>
                            Sector
                            <input
                                type="text"
                                name="sector"
                                value={formNuevo.sector}
                                onChange={onChange}
                            />
                        </label>
                    )}

                    <div className="usuarios-modal__actions">
                        <DashboardAction action="back" variant="secondary" type="button" onClick={onClose}>
                            Cancelar
                        </DashboardAction>

                        <DashboardAction action="create" variant="primary" type="submit">
                            Registrar usuario
                        </DashboardAction>
                    </div>
                </form>
            </div>
        </div>
    );
}

export default NuevoUsuarioModal;
