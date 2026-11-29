import MobileFeedback from "./MobileFeedback";
import { useCallback, useEffect, useRef, useState } from "react";
import { FiCheckCircle, FiKey, FiLock, FiMail, FiShield } from "react-icons/fi";
import googleLogo from "../assets/google-g.png";
import CambiarCorreoFirebase from "./CambiarCorreoFirebase";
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

  return (
    <section className="metodos-acceso" aria-labelledby="titulo-metodos-acceso">
      <header className="mobile-profile-section-heading"><span><FiShield aria-hidden="true" /></span><div><h2 id="titulo-metodos-acceso">Métodos de acceso</h2><p>Elegí cómo ingresar a tu cuenta.</p></div></header>
      {errorConsulta && (
        <>
          <MobileFeedback variant="error" role="alert">{errorConsulta}</MobileFeedback>
          <button type="button" onClick={() => ejecutar(cargarAcceso)} disabled={ocupado}>Reintentar</button>
        </>
      )}
      {!accesoListo && !errorConsulta && <p role="status">Cargando métodos de acceso...</p>}
      {accesoListo && (
        <>
          {google && <p>Google vinculado. Desvinculalo para cambiar el correo o la contraseña desde Perfil.</p>}
          {mensaje && <MobileFeedback variant="success" role="status">{mensaje}</MobileFeedback>}
          {error && <MobileFeedback variant="error" role="alert">{error}</MobileFeedback>}
          {!accion && (
            <div className="mobile-profile-methods">
              <article className="mobile-profile-method">
                <header><span className="mobile-profile-method-icon"><FiLock aria-hidden="true" /></span><div><h3>Correo y contraseña</h3><p>{tienePassword || perfil.password_local ? "Contraseña configurada" : "Sin contraseña configurada"}</p></div>{(tienePassword || perfil.password_local) && <FiCheckCircle className="mobile-profile-method-check" aria-label="Método habilitado" />}</header>
                <div className="metodos-acceso__acciones">
                  {google && !tienePassword && <button type="button" onClick={() => abrir("configurar")}><FiKey aria-hidden="true" />{nombres.configurar}</button>}
                  {puedeCambiarPassword && <button type="button" onClick={() => abrir("password")}><FiKey aria-hidden="true" />{nombres.password}</button>}
                </div>
              </article>
              <article className="mobile-profile-method">
                <header><span className="mobile-profile-method-icon"><FiMail aria-hidden="true" /></span><div><h3>Correo de acceso</h3><p>{perfil.email || "Sin correo registrado"}</p></div></header>
                {puedeCambiarCorreo && <div className="metodos-acceso__acciones"><button type="button" onClick={() => abrir("correo")}><FiMail aria-hidden="true" />{nombres.correo}</button></div>}
              </article>
              <article className="mobile-profile-method">
                <header><span className="mobile-profile-method-icon mobile-profile-method-icon--google"><img src={googleLogo} width="22" height="22" alt="" /></span><div><h3>Google</h3><p>{google ? "Cuenta vinculada" : googlePendiente ? "Vínculo pendiente" : "Cuenta no vinculada"}</p></div>{google && <FiCheckCircle className="mobile-profile-method-check" aria-label="Método habilitado" />}</header>
                <div className="metodos-acceso__acciones">
                  {(google || googlePendiente) && tienePassword && <button type="button" className="mobile-profile-unlink" onClick={() => abrir("desvincular")}><img src={googleLogo} width="18" height="18" alt="" />{googlePendiente ? "Quitar vínculo pendiente" : nombres.desvincular}</button>}
                  {!google && tienePassword && <button type="button" className="mobile-profile-google" onClick={() => abrir("vincular")}><img src={googleLogo} width="20" height="20" alt="" />{nombres.vincular}</button>}
                </div>
              </article>
            </div>
          )}
          {accion === "correo" && puedeCambiarCorreo && (
            <>
              <CambiarCorreoFirebase perfil={perfil} pedir={pedir} onActualizado={onActualizado} />
              <button type="button" onClick={() => abrir("")}>Volver a métodos de acceso</button>
            </>
          )}
          {accion && accion !== "correo" && (
            <form onSubmit={enviar} className="metodos-acceso__detalle">
              <h3>{nombres[accion]}</h3>
              <fieldset disabled={ocupado}>
                {muestraPassword && (
                  <label>
                    Contraseña actual
                    <input type="password" value={password} autoComplete="current-password" required
                      onChange={(event) => setPassword(event.target.value)} />
                  </label>
                )}
                {muestraNueva && (
                  <>
                    <label>
                      Nueva contraseña
                      <input type="password" value={nueva} autoComplete="new-password" required minLength={8}
                        onChange={(event) => setNueva(event.target.value)} />
                    </label>
                    <label>
                      Confirmar contraseña
                      <input type="password" value={confirmacion} autoComplete="new-password" required
                        onChange={(event) => setConfirmacion(event.target.value)} />
                    </label>
                  </>
                )}
              </fieldset>
              {accion === "vincular" && vinculo && <p>Elegí en Google la cuenta que usa el correo {perfil.email}.</p>}
              <div className="metodos-acceso__acciones">
                <button type="submit" className="metodos-acceso__principal" disabled={ocupado}>
                  {ocupado ? "Un momento..." : accion === "configurar" || (accion === "vincular" && vinculo)
                    ? "Confirmar con Google" : accion === "vincular" ? "Continuar" : nombres[accion]}
                </button>
                <button type="button" onClick={() => abrir("")} disabled={ocupado}>Cancelar</button>
              </div>
            </form>
          )}
        </>
      )}
    </section>
  );
}
