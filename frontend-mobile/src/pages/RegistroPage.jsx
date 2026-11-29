import MobileFeedback from "../components/MobileFeedback";
import { useRef, useState } from "react";
import { Link } from "react-router-dom";
import { createUserWithEmailAndPassword, GoogleAuthProvider, signInWithPopup } from "firebase/auth";
import { FiArrowRight, FiCheckCircle, FiClock, FiEye, FiEyeOff, FiLock, FiMail, FiShield, FiUser } from "react-icons/fi";
import googleLogo from "../assets/google-g.png";
import { auth } from "../firebase";
import { API_URL } from "../utils/api";
import ThemeToggle from "../components/ThemeToggle";

export default function RegistroPage() {
  const [form, setForm] = useState({ nombre: "", apellido: "", username: "", email: "", password: "" });
  const [mostrarPassword, setMostrarPassword] = useState(false);
  const credencial = useRef(null);
  const [vinculado, setVinculado] = useState(false);
  const [google, setGoogle] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState("");
  const [enviado, setEnviado] = useState(false);
  const vincular = async () => {
    setOcupado(true); setError("");
    try {
      const resultado = await signInWithPopup(auth, new GoogleAuthProvider());
      credencial.current = resultado.user;
      setVinculado(true);
      const [nombre = "", ...apellido] = (resultado.user.displayName || "").split(" ");
      setForm((actual) => ({ ...actual, nombre: actual.nombre || nombre, apellido: actual.apellido || apellido.join(" "), email: resultado.user.email || "", password: "" }));
      setGoogle(true);
    } catch { setError("No se pudo vincular Google. Volvé a intentar."); }
    finally { setOcupado(false); }
  };
  const enviar = async (event) => {
    event.preventDefault();
    if (ocupado) return;
    setOcupado(true); setError("");
    try {
      if (!credencial.current) {
        const resultado = await createUserWithEmailAndPassword(auth, form.email, form.password);
        credencial.current = resultado.user;
        setVinculado(true);
      }
      const firebaseToken = await credencial.current.getIdToken();
      const respuesta = await fetch(`${API_URL}/api/auth/registro-firebase`, {
        method: "POST", headers: { "Content-Type": "application/json" }, signal: AbortSignal.timeout(20000),
        body: JSON.stringify({ nombre: form.nombre, apellido: form.apellido, username: form.username, email: form.email, firebaseToken }),
      });
      const datos = await respuesta.json();
      if (!respuesta.ok) throw new Error(datos.mensaje || "No se pudo enviar la solicitud.");
      setEnviado(true);
    } catch (err) {
      const mensajes = {
        "auth/email-already-in-use": "Este email ya tiene una cuenta. Ingresá con ella o solicitá ayuda al administrador.",
        "auth/weak-password": "La contraseña es demasiado débil.",
      };
      setError(mensajes[err.code] || (["TypeError", "TimeoutError", "SyntaxError"].includes(err.name)
        ? "No se pudo confirmar la solicitud. Consultá con el administrador antes de volver a enviarla." : err.message));
    } finally { setOcupado(false); }
  };
  return <main className="login-page mobile-login mobile-register">
    <header className="mobile-login-top"><Link to="/login" className="mobile-login-logo"><img src="/pwa-192.png" alt="" /><span>Trukly</span></Link><ThemeToggle /></header>
    <section className="login-brand">
      <span className="mobile-login-eyebrow">SUMATE A TU EQUIPO</span>
      <h1>El próximo viaje,<br /><em>empieza acá.</em></h1>
      <p>Creá tu cuenta de chofer y llevá tu operación con vos.</p>
    </section>
    <section className="login-card" aria-labelledby="mobile-register-title">
      <div className="login-card-title"><span className="mobile-login-welcome">ALTA DE CHOFER</span><h2 id="mobile-register-title">{enviado ? "Solicitud enviada" : "Solicitar acceso"}</h2><p>{enviado ? "Ya diste el primer paso para sumarte." : "Completá tus datos para empezar."}</p></div>
      {enviado ? <>
        <div className="mobile-register-success" role="status"><FiCheckCircle aria-hidden="true" /><h3>Recibimos tu solicitud</h3><p>El administrador debe aprobar tu cuenta. Después completá tu licencia y legajo en Perfil.</p></div>
        <Link className="button primary wide" to="/login">Volver al inicio de sesión <FiArrowRight aria-hidden="true" /></Link>
      </> : <>
        {error && <MobileFeedback variant="error" role="alert">{error}</MobileFeedback>}
        <p className="mobile-register-notice"><FiClock aria-hidden="true" /><span>Tu cuenta quedará pendiente de aprobación por el administrador.</span></p>
        {!vinculado && <>
          <button type="button" className="button google wide" disabled={ocupado} aria-busy={ocupado} onClick={vincular}><img src={googleLogo} width="20" height="20" alt="" />Continuar con Google</button>
          <div className="login-divider"><span>o registrate con tu email</span></div>
        </>}
        {google && <p className="mobile-register-linked"><FiCheckCircle aria-hidden="true" />Cuenta de Google vinculada</p>}
        <form onSubmit={enviar}><fieldset disabled={ocupado} className="registration-fields">
          {[["nombre", "Nombre", "text", "Tu nombre", "given-name"], ["apellido", "Apellido", "text", "Tu apellido", "family-name"], ["username", "Usuario", "text", "Elegí tu nombre de usuario", "username"], ["email", "Email", "email", "nombre@empresa.com", "email"]].map(([campo, texto, tipo, placeholder, autocomplete]) => <div className="mobile-register-control" key={campo}>
            <label htmlFor={`register-${campo}`}>{texto}</label>
            <div className="mobile-login-field">{campo === "email" ? <FiMail aria-hidden="true" /> : <FiUser aria-hidden="true" />}<input id={`register-${campo}`} required type={tipo} placeholder={placeholder} autoComplete={autocomplete} autoCapitalize={campo === "username" || campo === "email" ? "none" : "words"} spellCheck={false} pattern={campo === "nombre" || campo === "apellido" ? "[\\p{L} ]+" : undefined} title={campo === "nombre" || campo === "apellido" ? "Solo letras y espacios, incluidas tildes y ñ. Sin números ni símbolos." : undefined} maxLength={campo === "nombre" || campo === "apellido" ? 100 : undefined} readOnly={campo === "email" && vinculado} value={form[campo]} onChange={(event) => setForm({ ...form, [campo]: event.target.value })} /></div>
          </div>)}
          {!google && !vinculado && <div className="mobile-register-control">
            <label htmlFor="register-password">Contraseña</label><div className="password-field mobile-login-field"><FiLock aria-hidden="true" /><input id="register-password" required type={mostrarPassword ? "text" : "password"} minLength={8} pattern="(?=.*[0-9]).{8,}" title="Mínimo 8 caracteres y un número" placeholder="Creá una contraseña" autoComplete="new-password" aria-describedby="register-password-hint" value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} /><button type="button" onClick={() => setMostrarPassword(!mostrarPassword)} aria-label={mostrarPassword ? "Ocultar contraseña" : "Mostrar contraseña"} aria-pressed={mostrarPassword}>{mostrarPassword ? <FiEye aria-hidden="true" /> : <FiEyeOff aria-hidden="true" />}</button></div>
            <p id="register-password-hint" className="mobile-register-hint">Usá al menos 8 caracteres y un número.</p>
          </div>}
          <button type="submit" className="button primary wide mobile-login-submit" aria-busy={ocupado}><span>{ocupado ? "Enviando..." : "Solicitar acceso"}</span><FiArrowRight aria-hidden="true" /></button>
        </fieldset></form>
        <p className="mobile-login-register">¿Ya tenés una cuenta? <Link to="/login">Iniciar sesión <FiArrowRight aria-hidden="true" /></Link></p>
      </>}
    </section>
    <footer className="mobile-login-footer"><FiShield aria-hidden="true" />Conectados en cada kilómetro.</footer>
  </main>;
}
