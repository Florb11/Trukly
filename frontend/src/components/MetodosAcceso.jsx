import DashboardAction from "./DashboardAction";
import StatusBadge from "./StatusBadge";
import { useCallback, useEffect, useRef, useState } from "react";
import { FiLock, FiMail, FiShield } from "react-icons/fi";
import CambiarCorreoFirebase from "./CambiarCorreoFirebase";
import GoogleSignInButton from "./GoogleSignInButton";
import PasswordInput from "./PasswordInput";
import FormMessage from "./FormMessage";
import googleLogo from "../assets/google-g.png";
import { showFormValidation } from "../utils/formValidation";
import {
  confirmarGoogle, confirmarPassword, elegirGoogleParaVincular, mensajeAcceso,
} from "../utils/firebasePerfil";
import "./CambiarCorreoFirebase.css";

const nombres = {
  vincular: "Vincular Google",
  desvincular: "Desvincular Google",
  configurar: "Configurar contraseña",
  password: "Cambiar contraseña",
  correo: "Cambiar correo de acceso",
};

export default function MetodosAcceso({ perfil, solicitar, onActualizado }) {
  const [acceso, setAcceso] = useState(null);
  const [errorConsulta, setErrorConsulta] = useState("");
  const [accion, setAccion] = useState("");
  const [password, setPassword] = useState("");
  const [nueva, setNueva] = useState("");
  const [confirmacion, setConfirmacion] = useState("");
  const [vinculo, setVinculo] = useState(null);
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState("");
  const [mensaje, setMensaje] = useState("");
  const bloqueo = useRef(false);

  const pedir = useCallback(async (ruta, method = "GET", datos) => {
    const respuesta = await solicitar(ruta, {
      method,
      ...(datos ? { body: JSON.stringify(datos) } : {}),
      signal: AbortSignal.timeout(20000),
    });
    if (!respuesta) throw new Error("La sesión venció. Volvé a ingresar.");
    if (!(respuesta.respuesta || respuesta.response).ok) {
      throw new Error(respuesta.data.mensaje || "No se pudo completar la acción.");
    }
    return respuesta.data;
  }, [solicitar]);

  useEffect(() => {
    if (!perfil.firebase_uid) return;
    let vigente = true;
    pedir("/api/perfil/acceso")
      .then((datos) => { if (vigente) setAcceso(datos.acceso); })
      .catch((err) => { if (vigente) setErrorConsulta(mensajeAcceso(err)); });
    return () => { vigente = false; };
  }, [pedir, perfil.firebase_uid]);

  async function cargarAcceso() {
    try {
      const datos = await pedir("/api/perfil/acceso");
      setAcceso(datos.acceso);
      setErrorConsulta("");
    } catch (err) {
      setAcceso(null);
      setErrorConsulta(mensajeAcceso(err));
    }
  }

  function abrir(nuevaAccion) {
    setAccion(nuevaAccion);
    setPassword("");
    setNueva("");
    setConfirmacion("");
    setVinculo(null);
    setError("");
    setMensaje("");
  }

  async function ejecutar(operacion, actualizarAcceso = false) {
    if (bloqueo.current) return;
    bloqueo.current = true;
    setOcupado(true);
    setError("");
    setMensaje("");
    try {
      const resultado = await operacion();
      if (resultado) {
        abrir("");
        setMensaje(resultado.mensaje);
      }
    } catch (err) {
      setError(mensajeAcceso(err));
    } finally {
      if (actualizarAcceso) await cargarAcceso();
      bloqueo.current = false;
      setOcupado(false);
    }
  }

  function enviar(event) {
    event.preventDefault();

    if (accion === "vincular" && vinculo) {
      return ejecutar(async () => {
        const cuenta = await elegirGoogleParaVincular(vinculo.cuenta, perfil);
        return pedir("/api/perfil/acceso/google", "POST", {
          firebaseTokenPassword: vinculo.token,
          firebaseTokenGoogle: await cuenta.getIdToken(true),
        });
      }, true);
    }

    return ejecutar(async () => {
      if (accion === "vincular") {
        const cuenta = await confirmarPassword(perfil, password);
        setVinculo({ cuenta, token: await cuenta.getIdToken(true) });
        setPassword("");
        return;
      }

      if (accion === "desvincular") {
        const cuenta = await confirmarPassword(perfil, password);
        return pedir("/api/perfil/acceso/google", "DELETE", { firebaseToken: await cuenta.getIdToken(true) });
      }

      if (nueva !== confirmacion) throw new Error("Las contraseñas nuevas no coinciden.");
      const datos = { password_nueva: nueva, confirmar_password: confirmacion };
      if (accion === "configurar") {
        const cuenta = await confirmarGoogle(perfil);
        datos.firebaseToken = await cuenta.getIdToken(true);
        return pedir("/api/perfil/acceso/password", "POST", datos);
      }

      if (perfil.firebase_uid && !perfil.password_local) {
        const cuenta = await confirmarPassword(perfil, password);
        datos.firebaseToken = await cuenta.getIdToken(true);
      }
      return pedir("/api/perfil/password", "PUT", { ...datos, password_actual: password });
    }, accion === "configurar" || accion === "desvincular");
  }

  const google = acceso?.google_vinculado;
  const tienePassword = acceso?.tiene_password;
  const accesoListo = !perfil.firebase_uid || !!acceso;
  const puedeCambiarPassword = accesoListo && !google && (tienePassword || perfil.password_local);
  const puedeCambiarCorreo = !google && tienePassword && !!perfil.email;
  const googlePendiente = !google && acceso?.google_en_firebase;
  const muestraPassword = accion === "password" || accion === "desvincular" || (accion === "vincular" && !vinculo);
  const muestraNueva = accion === "configurar" || accion === "password";
  const confirmaConGoogle = accion === "configurar" || (accion === "vincular" && vinculo);
  const textoEnvio = ocupado ? "Un momento..." : confirmaConGoogle
    ? "Confirmar con Google" : accion === "vincular" ? "Continuar" : nombres[accion];

  return (
    <section className="metodos-acceso" aria-labelledby="titulo-metodos-acceso">
      <header className="profile-section-heading"><div><span className="profile-section-icon"><FiShield aria-hidden="true" /></span><div><h2 id="titulo-metodos-acceso">Métodos de acceso</h2><p>Elegí cómo ingresás y gestioná la seguridad de tu cuenta.</p></div></div></header>
      {errorConsulta && (
        <>
          <FormMessage variant="error">{errorConsulta}</FormMessage>
          <DashboardAction action="retry" variant="secondary" type="button" onClick={() => ejecutar(cargarAcceso)} disabled={ocupado}>Reintentar</DashboardAction>
        </>
      )}
      {!accesoListo && !errorConsulta && <p role="status">Cargando métodos de acceso...</p>}
      {accesoListo && (
        <>
          {google && <FormMessage variant="info">{tienePassword
            ? "Google está vinculado. Desvinculalo para cambiar el correo o la contraseña desde tu perfil."
            : "Google está vinculado. Configurá una contraseña para sumar otro método de acceso."}</FormMessage>}
          {mensaje && <FormMessage variant="success">{mensaje}</FormMessage>}
          {error && <FormMessage variant="error">{error}</FormMessage>}
          {!accion && (
            <div className="metodos-acceso__lista">
              <article className="metodos-acceso__metodo"><span className="metodos-acceso__icono"><FiLock aria-hidden="true" /></span><div className="metodos-acceso__informacion"><h3>Correo y contraseña</h3><p>{tienePassword || perfil.password_local ? "Tu contraseña está configurada para ingresar." : "Todavía no configuraste una contraseña."}</p><StatusBadge state={tienePassword || perfil.password_local ? "habilitado" : "sin configurar"} /></div><div className="metodos-acceso__opciones">{google && !tienePassword && <DashboardAction action="edit" variant="primary" compact type="button" onClick={() => abrir("configurar")}>{nombres.configurar}</DashboardAction>}{puedeCambiarPassword && <DashboardAction action="edit" variant="primary" compact type="button" onClick={() => abrir("password")}>{nombres.password}</DashboardAction>}</div></article>
              <article className="metodos-acceso__metodo"><span className="metodos-acceso__icono metodos-acceso__icono--google"><img src={googleLogo} alt="" width="22" height="22" /></span><div className="metodos-acceso__informacion"><h3>Google</h3><p>{google ? perfil.email : "Conectá tu cuenta de Google para ingresar."}</p><StatusBadge state={google ? "vinculado" : googlePendiente ? "vinculacion pendiente" : "sin vincular"} /></div><div className="metodos-acceso__opciones">{tienePassword && <>{(google || googlePendiente) && <GoogleSignInButton onClick={() => abrir("desvincular")}>{googlePendiente ? "Quitar vínculo pendiente" : nombres.desvincular}</GoogleSignInButton>}{!google && <GoogleSignInButton onClick={() => abrir("vincular")}>{nombres.vincular}</GoogleSignInButton>}</>}</div></article>
              <article className="metodos-acceso__metodo"><span className="metodos-acceso__icono"><FiMail aria-hidden="true" /></span><div className="metodos-acceso__informacion"><h3>Correo de acceso</h3><p>{perfil.email || "Sin correo registrado"}</p><small>Usamos esta dirección para identificar tu cuenta.</small></div><div className="metodos-acceso__opciones">{puedeCambiarCorreo && <DashboardAction action="edit" variant="primary" compact type="button" onClick={() => abrir("correo")}>{nombres.correo}</DashboardAction>}</div></article>
            </div>
          )}
          {accion === "correo" && puedeCambiarCorreo && (
            <>
              <CambiarCorreoFirebase perfil={perfil} pedir={pedir} onActualizado={onActualizado} />
              <DashboardAction action="back" variant="secondary" type="button" onClick={() => abrir("")}>Volver a métodos de acceso</DashboardAction>
            </>
          )}
          {accion && accion !== "correo" && (
            <form onSubmit={enviar} className="metodos-acceso__detalle" onInvalid={(event) => showFormValidation(event, setError)}>
              <h3>{nombres[accion]}</h3>
              <fieldset disabled={ocupado}>
                {muestraPassword && (
                  <label>
                    <span>Contraseña actual</span>
                    <PasswordInput id="perfil-password-actual" aria-label="Contraseña actual" value={password} autoComplete="current-password" required
                      onChange={(event) => setPassword(event.target.value)} />
                  </label>
                )}
                {muestraNueva && (
                  <>
                    <label>
                      <span>Nueva contraseña</span>
                      <PasswordInput id="perfil-password-nueva" aria-label="Nueva contraseña" value={nueva} autoComplete="new-password" required minLength={8}
                        onChange={(event) => setNueva(event.target.value)} />
                    </label>
                    <label>
                      <span>Confirmar contraseña</span>
                      <PasswordInput id="perfil-password-confirmacion" aria-label="Confirmar contraseña" value={confirmacion} autoComplete="new-password" required
                        onChange={(event) => setConfirmacion(event.target.value)} />
                    </label>
                  </>
                )}
              </fieldset>
              {accion === "vincular" && vinculo && <p>Elegí en Google la cuenta que usa el correo {perfil.email}.</p>}
              <div className="metodos-acceso__acciones">
                {confirmaConGoogle ? (
                  <GoogleSignInButton type="submit" loading={ocupado}>{textoEnvio}</GoogleSignInButton>
                ) : (
                  <DashboardAction action="save" variant="primary" type="submit" className="metodos-acceso__principal" disabled={ocupado}>{textoEnvio}</DashboardAction>
                )}
                <DashboardAction action="back" variant="secondary" type="button" onClick={() => abrir("")} disabled={ocupado}>Cancelar</DashboardAction>
              </div>
            </form>
          )}
        </>
      )}
    </section>
  );
}
