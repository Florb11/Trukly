import MobileFeedback from "../components/MobileFeedback";
import FotoPerfil from "../components/FotoPerfil";
import MetodosAcceso from "../components/MetodosAcceso";
import { useEffect, useState } from "react";
import { FiCamera, FiCheckCircle, FiClock, FiFileText, FiInfo, FiLogOut, FiMail, FiSave, FiShield, FiTool, FiTruck, FiUser } from "react-icons/fi";
import "./PerfilPage.css";
import { useAuth } from "../context/AuthContext";
import { API_URL, apiFetch } from "../utils/api";

export default function PerfilPage() {
  const { usuario, logout, actualizarUsuario } = useAuth();
  const [perfil, setPerfil] = useState(null);
  const [form, setForm] = useState({});
  const [cargando, setCargando] = useState(true);
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState("");
  const [mensaje, setMensaje] = useState("");
  useEffect(() => {
    const controller = new AbortController();
    const id = setTimeout(async () => {
      try {
        const resultado = await apiFetch("/api/perfil", { signal: AbortSignal.any([controller.signal, AbortSignal.timeout(20000)]) });
        if (!resultado) return;
        if (!resultado.response.ok) throw new Error(resultado.data.mensaje || "No se pudo cargar el perfil.");
        const datos = resultado.data.perfil;
        setPerfil(datos);
        setForm(Object.fromEntries(["nombre", "apellido", "email", "licencia", "vencimientoLicencia", "legajo"].map((campo) => [campo, datos[campo] || ""])));
      } catch (err) { if (!controller.signal.aborted) setError(["TypeError", "TimeoutError"].includes(err.name) ? "No se pudo cargar el perfil. Revisá tu conexión y volvé a abrir esta sección." : err.message); }
      finally { if (!controller.signal.aborted) setCargando(false); }
    }, 0);
    return () => { clearTimeout(id); controller.abort(); };
  }, []);
  const guardar = async (event) => {
    event.preventDefault();
    if (ocupado) return;
    setOcupado(true); setError(""); setMensaje("");
    try {
      const datos = { nombre: form.nombre, apellido: form.apellido, email: form.email };
      if (perfil.rol === "chofer") Object.assign(datos, { licencia: form.licencia, vencimientoLicencia: form.vencimientoLicencia, legajo: form.legajo });
      const resultado = await apiFetch("/api/perfil", { method: "PUT", body: JSON.stringify(datos), signal: AbortSignal.timeout(20000) });
      if (!resultado) return;
      if (!resultado.response.ok) throw new Error(resultado.data.mensaje || "No se pudo guardar el perfil.");
      setPerfil(resultado.data.perfil); actualizarUsuario(resultado.data.perfil);
      setMensaje("Perfil actualizado.");
    } catch (err) { setError(["TypeError", "TimeoutError"].includes(err.name) ? "No se pudo confirmar el cambio. Revisá tu conexión y recargá el perfil." : err.message); }
    finally { setOcupado(false); }
  };
  const subirFoto = async (event) => {
    const archivo = event.target.files?.[0];
    event.target.value = "";
    if (!archivo || ocupado) return;
    setError(""); setMensaje("");
    if (!/\.(jpe?g|png|webp)$/i.test(archivo.name) || archivo.size > 3 * 1024 * 1024) {
      setError("Elegí una imagen JPG, PNG o WEBP de hasta 3 MB."); return;
    }
    setOcupado(true);
    try {
      const datos = new FormData(); datos.append("foto", archivo);
      const resultado = await apiFetch("/api/perfil/foto", { method: "POST", body: datos, signal: AbortSignal.timeout(30000) });
      if (!resultado) return;
      if (!resultado.response.ok) throw new Error(resultado.data.mensaje || "No se pudo guardar la foto.");
      const cambio = { foto_perfil: resultado.data.foto_perfil };
      setPerfil((actual) => ({ ...actual, ...cambio })); actualizarUsuario(cambio);
      setMensaje("Foto actualizada.");
    } catch (err) { setError(["TypeError", "TimeoutError"].includes(err.name) ? "No se pudo confirmar la foto. Revisá tu conexión y recargá el perfil." : err.message); }
    finally { setOcupado(false); }
  };
  const datos = perfil || usuario;
  const foto = datos?.foto_perfil ? new URL(datos.foto_perfil, API_URL).href : null;
  const rol = datos?.rol;
  const nombreRol = rol === "chofer" ? "Chofer" : rol === "mecanico" ? "Mecánico" : rol === "operador" ? "Operador logístico" : "Miembro del equipo";
  const RoleIcon = rol === "chofer" ? FiTruck : rol === "mecanico" ? FiTool : FiFileText;
  return <section className="page-stack mobile-profile">
    <header className="page-heading mobile-profile-heading"><span>MI CUENTA</span><h1>Mi perfil</h1><p>Tu información, tus accesos y tu equipo.</p></header>
    {error && <MobileFeedback variant="error" role="alert">{error}</MobileFeedback>}{mensaje && <MobileFeedback variant="success" role="status">{mensaje}</MobileFeedback>}
    {cargando ? <div className="mobile-profile-loading" role="status"><span />Cargando tu perfil…</div> : <>
      <article className="mobile-profile-identity">
        <div className="mobile-profile-cover"><span>TRUKLY / MI PERFIL</span><FiShield aria-hidden="true" /></div>
        <div className="mobile-profile-person">
          <div className="mobile-profile-avatar"><FotoPerfil src={foto} alt={`Foto de ${datos?.nombre || "perfil"}`} /></div>
          <label className="mobile-profile-photo"><FiCamera aria-hidden="true" /><span>{ocupado ? "Procesando…" : "Cambiar foto"}</span><input aria-label="Cambiar foto de perfil" type="file" accept="image/jpeg,image/png,image/webp" disabled={ocupado || !perfil} onChange={subirFoto} /></label>
          <h2>{datos?.nombre} {datos?.apellido}</h2>
          <p><RoleIcon aria-hidden="true" />{nombreRol}<span aria-hidden="true">·</span>Trukly</p>
          {datos?.estado && <span className={`mobile-profile-state${datos.estado === "activo" ? " mobile-profile-state--active" : ""}`}><FiCheckCircle aria-hidden="true" />{datos.estado === "activo" ? "Cuenta activa" : datos.estado === "pendiente" ? "Cuenta pendiente" : datos.estado === "inactivo" ? "Cuenta inactiva" : datos.estado}</span>}
        </div>
      </article>
      {perfil?.rol === "chofer" && <article className="mobile-profile-hours">
        <header><span><FiClock aria-hidden="true" />Tu actividad</span><small>{perfil.horas_viaje?.mes || "Este mes"}</small></header>
        <strong>{perfil.horas_viaje?.duracion || "Información no disponible"}</strong><p>Horas en viaje confirmadas</p>
        <div><span><b>{perfil.horas_viaje?.viajes_confirmados ?? "—"}</b> viajes confirmados</span><span><b>{perfil.horas_viaje?.viajes_en_curso ?? "—"}</b> en curso</span></div>
        <small>Incluye paradas y descansos. Solo suman viajes con salida y regreso válidos.</small>
      </article>}
      {perfil && <form className="mobile-profile-form" onSubmit={guardar}>
        <fieldset disabled={ocupado}>
          <legend className="mobile-profile-sr">Editar información del perfil</legend>
          <section className="mobile-profile-section" aria-labelledby="profile-personal-title">
            <header className="mobile-profile-section-heading"><span><FiUser aria-hidden="true" /></span><div><h2 id="profile-personal-title">Datos personales</h2><p>La información que te identifica.</p></div></header>
            <div className="mobile-profile-fields">
              {[["nombre", "Nombre", "text", "given-name"], ["apellido", "Apellido", "text", "family-name"], ["email", "Correo electrónico", "email", "email"]].map(([campo, texto, tipo, autocomplete]) => <label key={campo} className={campo === "email" ? "mobile-profile-field-wide" : ""}>{texto}<input type={tipo} autoComplete={autocomplete} maxLength={campo === "email" ? 150 : 100} pattern={campo === "nombre" || campo === "apellido" ? "[\\p{L} ]+" : undefined} title={campo === "nombre" || campo === "apellido" ? "Solo letras y espacios, incluidas tildes y ñ. Sin números ni símbolos." : undefined} required readOnly={campo === "email" && Boolean(perfil.firebase_uid)} value={form[campo]} onChange={(event) => setForm({ ...form, [campo]: event.target.value })} /></label>)}
              <label className="mobile-profile-field-wide">Usuario<input readOnly value={perfil.username || ""} /></label>
            </div>
            {perfil.firebase_uid && <p className="mobile-profile-note"><FiMail aria-hidden="true" /><span>Para cambiar tu correo, usá la sección Métodos de acceso.</span></p>}
          </section>
          <section className="mobile-profile-section" aria-labelledby="profile-role-title">
            <header className="mobile-profile-section-heading"><span><RoleIcon aria-hidden="true" /></span><div><h2 id="profile-role-title">{rol === "chofer" ? "Datos de conducción" : "Información del equipo"}</h2><p>{rol === "chofer" ? "Tu licencia y documentación." : "Los datos de tu rol en Trukly."}</p></div></header>
            <div className="mobile-profile-fields">
              {perfil.rol === "chofer" ? [["licencia", "Licencia", "text"], ["vencimientoLicencia", "Vencimiento de licencia", "date"], ["legajo", "Legajo", "text"]].map(([campo, texto, tipo]) => <label className="mobile-profile-field-wide" key={campo}>{texto}<input type={tipo} maxLength={tipo === "text" ? 50 : undefined} required value={form[campo]} onChange={(event) => setForm({ ...form, [campo]: event.target.value })} /></label>) : <>
                <label className="mobile-profile-field-wide">Legajo<input readOnly value={perfil.legajo || ""} /></label>
                <label className="mobile-profile-field-wide">{perfil.rol === "mecanico" ? "Especialidad" : "Sector"}<input readOnly value={perfil.especialidad || perfil.sector || ""} /></label>
              </>}
            </div>
            {rol !== "chofer" && <p className="mobile-profile-note"><FiInfo aria-hidden="true" /><span>Estos datos los administra tu equipo.</span></p>}
          </section>
          <button type="submit" className="mobile-profile-button mobile-profile-button--primary mobile-profile-save" aria-busy={ocupado}><FiSave aria-hidden="true" />{ocupado ? "Guardando..." : "Guardar cambios"}</button>
        </fieldset>
      </form>}
      {perfil && <MetodosAcceso perfil={perfil} solicitar={apiFetch}
        onActualizado={(datos) => { setPerfil(datos); setForm((actual) => ({ ...actual, email: datos.email })); actualizarUsuario(datos); }} />}
    </>}
    <section className="mobile-profile-session"><div><h2>Tu sesión</h2><p>Cerrá el acceso en este dispositivo.</p></div><button type="button" className="mobile-profile-button mobile-profile-button--danger" onClick={async () => {
      setOcupado(true);
      try { await logout(); }
      finally { setOcupado(false); }
    }} disabled={ocupado}><FiLogOut aria-hidden="true" />Cerrar sesión</button></section>
  </section>;
}
