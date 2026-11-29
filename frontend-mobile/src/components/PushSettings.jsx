import MobileFeedback from "./MobileFeedback";
import { useState } from "react";
import { FiBell, FiBellOff } from "react-icons/fi";
import MobileAction from "./MobileAction";
import { activarPush, desactivarPush } from "../utils/push";

export default function PushSettings() {
  const [activo, setActivo] = useState(() => Boolean(localStorage.getItem("trukly_push_token")));
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState("");
  const cambiar = async () => {
    setOcupado(true); setError("");
    try {
      if (activo) await desactivarPush(); else await activarPush();
      setActivo(!activo);
    } catch (err) { setError(err.message || "No se pudo cambiar la configuración."); }
    finally { setOcupado(false); }
  };
  return <section className="mobile-push-settings" aria-labelledby="push-settings-title"><div className="mobile-push-heading"><span><FiBell aria-hidden="true" /></span><div><h2 id="push-settings-title">Avisos en este dispositivo</h2><p>{activo ? "Los avisos push están activados." : "Recibí novedades sin tener la app abierta."}</p></div></div>
    <MobileAction type="button" tone={activo ? "neutral" : "success"} icon={activo ? FiBellOff : FiBell} disabled={ocupado} aria-busy={ocupado} onClick={cambiar}>
      {ocupado ? "Configurando..." : activo ? "Desactivar avisos push" : "Activar notificaciones"}
    </MobileAction>{error && <MobileFeedback variant="error" role="alert">{error}</MobileFeedback>}</section>;
}
