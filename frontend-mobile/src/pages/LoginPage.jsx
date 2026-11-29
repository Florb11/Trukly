import MobileFeedback from "../components/MobileFeedback";
import { useState } from "react";
import { FiArrowRight, FiEye, FiEyeOff, FiLock, FiUser, FiShield } from "react-icons/fi";
import LoginJourney from "../components/LoginJourney";
import googleLogo from "../assets/google-g.png";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { GoogleAuthProvider, sendPasswordResetEmail, signInWithEmailAndPassword, signInWithPopup, signOut } from "firebase/auth";
import { useAuth } from "../context/AuthContext";
import { auth } from "../firebase";
import { API_URL } from "../utils/api";
import ThemeToggle from "../components/ThemeToggle";

export default function LoginPage() {
  const { token, usuario, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ username: "", password: "" });
  const [mostrar, setMostrar] = useState(false);
  const [cargando, setCargando] = useState(false);
  const [googleProcesando, setGoogleProcesando] = useState(false);
  const [error, setError] = useState("");
  const [mostrarRecuperacion, setMostrarRecuperacion] = useState(false);
  const [correoRecuperacion, setCorreoRecuperacion] = useState("");
  const [recuperando, setRecuperando] = useState(false);
  const [mensaje, setMensaje] = useState("");

  if (token && ["chofer", "mecanico", "operador"].includes(usuario?.rol)) return <Navigate to="/" replace />;

  const submit = async (event) => {
    event.preventDefault();
    setCargando(true);
    setError("");
    setMensaje("");
    try {
      const response = await fetch(`${API_URL}/api/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      let data = await response.json();
      if ([401, 409].includes(response.status) && form.username.includes("@")) {
        try {
          const credencial = await signInWithEmailAndPassword(auth, form.username, form.password);
          const firebaseToken = await credencial.user.getIdToken();
          const firebaseResponse = await fetch(`${API_URL}/api/auth/firebase-login`, {
            method: "POST", headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ token: firebaseToken }), signal: AbortSignal.timeout(20000),
          });
          let firebaseData = await firebaseResponse.json();
          if (firebaseResponse.status === 409 && firebaseData.codigo === "migracion_pendiente") {
            const migracion = await fetch(`${API_URL}/api/auth/login`, {
              method: "POST", headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ ...form, firebaseToken }), signal: AbortSignal.timeout(20000),
            });
            firebaseData = await migracion.json();
            if (!migracion.ok) throw new Error(firebaseData.mensaje || "No se pudo vincular el acceso.");
          } else
          if (!firebaseResponse.ok) throw new Error(firebaseData.mensaje || "No se pudo iniciar sesión");
          if (!["chofer", "mecanico", "operador"].includes(firebaseData.usuario?.rol)) throw new Error("Tu rol no tiene acceso a mobile.");
          login(firebaseData.token, firebaseData.usuario);
          navigate("/", { replace: true });
          return;
        } catch (err) {
          throw new Error(err.code ? data.mensaje : err.message, { cause: err });
        }
      }
      if (!response.ok) throw new Error(data.mensaje || "No se pudo iniciar sesión");
      if (!["chofer", "mecanico", "operador"].includes(data.usuario?.rol)) throw new Error("Ingresá con una cuenta de chofer, mecánico u operador.");
      login(data.token, data.usuario);
      navigate("/", { replace: true });
    } catch (err) { setError(err.message); } finally { setCargando(false); }
  };

  const loginGoogle = async () => {
    if (googleProcesando) return;
    setGoogleProcesando(true);
    setError("");
    setMensaje("");

    try {
      const credencial = await signInWithPopup(auth, new GoogleAuthProvider());
      const firebaseToken = await credencial.user.getIdToken();
      const response = await fetch(`${API_URL}/api/auth/firebase-login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token: firebaseToken }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.mensaje || "No se pudo iniciar sesión con Google");
      if (!["chofer", "mecanico", "operador"].includes(data.usuario?.rol)) {
        await signOut(auth);
        throw new Error("Ingresá con una cuenta de chofer, mecánico u operador.");
      }
      login(data.token, data.usuario);
      navigate("/", { replace: true });
    } catch (err) {
      const mensajes = {
        "auth/popup-closed-by-user": "Se cerró la ventana de Google antes de completar el acceso.",
        "auth/popup-blocked": "El navegador bloqueó la ventana de Google. Permití popups para este sitio.",
        "auth/unauthorized-domain": "Este dominio no está autorizado en Firebase Authentication.",
        "auth/cancelled-popup-request": "Ya hay una ventana de Google abierta.",
      };
      setError(mensajes[err.code] || err.message || "No se pudo iniciar sesión con Google");
    } finally {
      setGoogleProcesando(false);
    }
  };

  const recuperarPassword = async (event) => {
    event.preventDefault();
    if (recuperando) return;
    const confirmacion = "Si el correo tiene acceso por contraseña, vas a recibir un enlace para recuperarla.";
    setRecuperando(true);
    setError("");
    setMensaje("");
    try {
      await sendPasswordResetEmail(auth, correoRecuperacion.trim());
      setMensaje(confirmacion);
      setMostrarRecuperacion(false);
    } catch (err) {
      if (err.code === "auth/user-not-found") {
        setMensaje(confirmacion);
        setMostrarRecuperacion(false);
      } else {
        setError("No se pudo enviar la recuperación. Volvé a intentarlo.");
      }
    } finally {
      setRecuperando(false);
    }
  };

  const params = new URLSearchParams(location.search);
  return (
    <main className="login-page mobile-login">
      <header className="mobile-login-top"><Link to="/login" className="mobile-login-logo"><img src="/pwa-192.png" alt="" /><span>Trukly</span></Link><ThemeToggle /></header>
      <section className="login-brand">
        <span className="mobile-login-eyebrow">TU FLOTA, SIEMPRE CON VOS</span>
        <h1>Tu operación,<br /><em>desde el camino.</em></h1>
        <p>Tus viajes, tu equipo y cada novedad.<br />Todo conectado, estés donde estés.</p>
        <LoginJourney />
      </section>
      <section className="login-card" aria-labelledby="mobile-login-title">
        <div className="login-card-title"><span className="mobile-login-welcome">BIENVENIDO DE NUEVO</span><h2 id="mobile-login-title">Ingresá a tu cuenta</h2><p>Continuá con tu operación en Trukly.</p></div>
        {(params.get("sesionExpirada") || params.get("rolInvalido")) && <MobileFeedback variant="warning" role="alert">Volvé a iniciar sesión con una cuenta habilitada.</MobileFeedback>}
        {error && <MobileFeedback variant="error" role="alert">{error}</MobileFeedback>}
        {mensaje && <MobileFeedback variant="success" role="status">{mensaje}</MobileFeedback>}
        <form onSubmit={submit}>
          <label htmlFor="mobile-login-user">Usuario o email</label><div className="mobile-login-field"><FiUser aria-hidden="true" /><input id="mobile-login-user" placeholder="Tu usuario o correo electrónico" value={form.username} onChange={(event) => setForm({ ...form, username: event.target.value })} autoComplete="username" autoCapitalize="none" spellCheck={false} required /></div>
          <label htmlFor="mobile-login-password">Contraseña</label><div className="password-field mobile-login-field"><FiLock aria-hidden="true" /><input id="mobile-login-password" placeholder="Ingresá tu contraseña" type={mostrar ? "text" : "password"} value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} autoComplete="current-password" required /><button type="button" onClick={() => setMostrar(!mostrar)} aria-label={mostrar ? "Ocultar contraseña" : "Mostrar contraseña"} aria-pressed={mostrar}>{mostrar ? <FiEye aria-hidden="true" /> : <FiEyeOff aria-hidden="true" />}</button></div>
          <button type="submit" className="button primary wide mobile-login-submit" disabled={cargando} aria-busy={cargando}><span>{cargando ? "Ingresando..." : "Entrar"}</span><FiArrowRight aria-hidden="true" /></button>
        </form>
        {mostrarRecuperacion ? (
          <form onSubmit={recuperarPassword}>
            <label>
              Correo de recuperación
              <input type="email" autoComplete="email" value={correoRecuperacion} required
                onChange={(event) => setCorreoRecuperacion(event.target.value)} />
            </label>
            <button className="button primary wide" type="submit" disabled={recuperando}>
              {recuperando ? "Enviando..." : "Enviar recuperación"}
            </button>
            <button className="button secondary wide" type="button" disabled={recuperando}
              onClick={() => setMostrarRecuperacion(false)}>Cancelar</button>
          </form>
        ) : (
          <button className="mobile-login-forgot" type="button" disabled={cargando || googleProcesando}
            onClick={() => {
              setCorreoRecuperacion(form.username.includes("@") ? form.username : "");
              setError("");
              setMensaje("");
              setMostrarRecuperacion(true);
            }}>Olvidé mi contraseña</button>
        )}
        <div className="login-divider"><span>o continuá con</span></div>
        <button className="button google wide" type="button" onClick={loginGoogle} disabled={googleProcesando || cargando}>
          <img src={googleLogo} width="20" height="20" alt="" /> {googleProcesando ? "Conectando..." : "Continuar con Google"}
        </button>
        <p className="mobile-login-register">¿Todavía no tenés una cuenta? <Link to="/registro">Solicitar acceso <FiArrowRight aria-hidden="true" /></Link></p>
      </section>
      <footer className="mobile-login-footer"><FiShield aria-hidden="true" />Conectados en cada kilómetro.</footer>
    </main>
  );
}
