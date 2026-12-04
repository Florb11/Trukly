import MobileFeedback from "../components/MobileFeedback";
import { useEffect, useRef, useState } from "react";
import { FiArrowRight, FiCamera, FiCheck, FiEdit3, FiNavigation, FiSquare, FiX } from "react-icons/fi";
import { FaQrcode } from "react-icons/fa";
import MobileAction, { MobileStatus } from "../components/MobileAction";
import { apiFetch } from "../utils/api";
import { viajesMasRecientes } from "../utils/ordenChofer";

function extraerIdViaje(valor) {
  const texto = String(valor || "").trim();
  const formato = texto.match(/^TRUKLY:VIAJE:(\d+)$/i);
  if (formato) return Number(formato[1]);
  try {
    const id = new URL(texto).searchParams.get("viaje");
    if (id && /^\d+$/.test(id)) return Number(id);
  } catch { /* También se acepta el ID solo. */ }
  return /^\d+$/.test(texto) ? Number(texto) : null;
}

export default function ScannerPage() {
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const frameRef = useRef(null);
  const detectorRef = useRef(null);
  const viajesRef = useRef([]);
  const [viajes, setViajes] = useState([]);
  const [codigo, setCodigo] = useState("");
  const [escaneando, setEscaneando] = useState(false);
  const [seleccionado, setSeleccionado] = useState(null);
  const [observacion, setObservacion] = useState("");
  const [procesando, setProcesando] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const [empresaValidada, setEmpresaValidada] = useState(false);

  const disponibles = viajes.filter((viaje) => ["aceptado", "en curso"].includes(viaje.estado?.toLowerCase()));

  const detenerCamara = () => {
    if (frameRef.current) cancelAnimationFrame(frameRef.current);
    streamRef.current?.getTracks().forEach((track) => track.stop());
    frameRef.current = null;
    streamRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
    setEscaneando(false);
  };

  const cargarViajes = async () => {
    const result = await apiFetch("/api/choferes/mis-viajes", { signal: AbortSignal.timeout(20000) });
    if (result?.response.ok) {
      const siguientesViajes = viajesMasRecientes(Array.isArray(result.data) ? result.data : []);
      viajesRef.current = siguientesViajes.filter((viaje) => ["aceptado", "en curso"].includes(viaje.estado?.toLowerCase()));
      setViajes(siguientesViajes);
    }
  };

  useEffect(() => {
    const id = requestAnimationFrame(() => cargarViajes().catch(() => {
      setFeedback({ type: "error", text: "No se pudieron cargar los viajes. Revisá tu conexión y volvé a abrir esta sección." });
    }));
    return () => {
      cancelAnimationFrame(id);
      if (frameRef.current) cancelAnimationFrame(frameRef.current);
      streamRef.current?.getTracks().forEach((track) => track.stop());
    };
  }, []);

  const validarCodigo = (valor) => {
    if (String(valor || "").trim() === "TRUKLY:EMPRESA:PRINCIPAL") {
      detenerCamara();
      setEmpresaValidada(true);
      const activos = viajesRef.current.filter((viaje) => viaje.estado?.toLowerCase() === "en curso");
      const candidatos = activos.length ? activos : viajesRef.current;
      if (candidatos.length === 1) setSeleccionado(candidatos[0]);
      setFeedback({ type: candidatos.length ? "ok" : "error", text: candidatos.length ? "Empresa reconocida. Confirmá el viaje a registrar." : "No tenés viajes habilitados. Primero aceptá la asignación en Mis viajes." });
      return true;
    }
    const id = extraerIdViaje(valor);
    const viaje = viajesRef.current.find((item) => item.id_viaje === id);
    if (!id || !viaje) {
      setFeedback({ type: "error", text: "El viaje no está habilitado para este control. Primero aceptalo en Mis viajes." });
      return false;
    }
    detenerCamara();
    setFeedback(null);
    setSeleccionado(viaje);
    return true;
  };

  const abrirCamara = async () => {
    setFeedback(null);
    if (!("BarcodeDetector" in window)) {
      setFeedback({ type: "error", text: "Este navegador no admite lectura QR. Usá el ingreso manual." });
      return;
    }
    try {
      detectorRef.current = new window.BarcodeDetector({ formats: ["qr_code"] });
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: "environment" } }, audio: false });
      streamRef.current = stream;
      setEscaneando(true);
      requestAnimationFrame(() => {
        videoRef.current.srcObject = stream;
        videoRef.current.play();
        const detectar = async () => {
          if (videoRef.current?.readyState >= 2) {
            try {
              const encontrados = await detectorRef.current.detect(videoRef.current);
              if (encontrados[0]?.rawValue && validarCodigo(encontrados[0].rawValue)) return;
            } catch { /* Se reintenta en el próximo cuadro. */ }
          }
          frameRef.current = requestAnimationFrame(detectar);
        };
        frameRef.current = requestAnimationFrame(detectar);
      });
    } catch (err) {
      detenerCamara();
      setFeedback({ type: "error", text: err.name === "NotAllowedError" ? "Necesitamos permiso para usar la cámara." : "No se pudo abrir la cámara." });
    }
  };

  const confirmar = async () => {
    if (procesando || !seleccionado) return;
    const tipo = seleccionado.estado?.toLowerCase() === "aceptado" ? "ingreso" : "salida";
    setProcesando(true);
    setFeedback(null);
    try {
      const result = await apiFetch(`/api/choferes/viajes/${seleccionado.id_viaje}/registro`, {
      method: "POST",
      signal: AbortSignal.timeout(20000),
      body: JSON.stringify({ tipo_registro: tipo, observacion: observacion.trim() }),
    });
    if (result?.response.ok) {
      setFeedback({ type: "ok", text: tipo === "ingreso" ? "Salida de la empresa registrada. Viaje en curso." : "Regreso a la empresa registrado. Viaje finalizado." });
      setEmpresaValidada(false);
      setSeleccionado(null);
      setCodigo("");
      setObservacion("");
      try {
        await cargarViajes();
      } catch {
        setFeedback({ type: "ok", text: "Movimiento guardado. No se pudieron actualizar los viajes; volvé a abrir la sección Viajes." });
      }
    } else setFeedback({ type: "error", text: result?.data.mensaje || "No se pudo guardar el registro." });
    } catch (err) {
      setFeedback({ type: "error", text: err.name === "TimeoutError" || err.name === "AbortError"
        ? "El servidor no respondió a tiempo. Revisá el estado en Viajes antes de volver a confirmar."
        : "No se pudo confirmar el movimiento por un problema de conexión. Revisá el estado en Viajes antes de reintentar." });
    } finally {
      setProcesando(false);
    }
  };

  const tipo = seleccionado?.estado?.toLowerCase() === "aceptado" ? "Salida de la empresa" : "Regreso a la empresa";
  return (
    <section className="page-stack mobile-workspace mobile-scanner">
      <header className="page-heading mobile-workspace-heading"><span>CONTROL DE VIAJE</span><h1>Registrá tu recorrido</h1><p>Escaneá el QR para registrar tu salida o tu regreso.</p></header>
      <MobileFeedback variant="info" className="mobile-scanner-guide"><span>Primero aceptá tu asignación en Mis viajes. Cada control queda asociado a tu viaje.</span></MobileFeedback>
      {feedback && !seleccionado && <MobileFeedback variant={feedback.type} role={feedback.type === "error" ? "alert" : "status"}> {feedback.text}</MobileFeedback>}
      <article className="scanner-card">
        <header className="mobile-scanner-card-heading"><span><FaQrcode aria-hidden="true" />Lector QR</span><small><i className={escaneando ? "is-active" : ""} />{escaneando ? "Cámara activa" : "Cámara apagada"}</small></header>
        <div className={`camera ${escaneando ? "active" : ""}`}><video ref={videoRef} muted playsInline aria-label="Vista de la cámara para escanear QR" />{!escaneando && <div><span className="mobile-scanner-camera-icon"><FaQrcode aria-hidden="true" /></span><strong>Enfocá el código QR</strong><span>Activá la cámara para comenzar.</span></div>}<i aria-hidden="true" /></div>
        <MobileAction type="button" tone={escaneando ? "danger" : "primary"} icon={escaneando ? FiSquare : FiCamera} className="mobile-action-wide" onClick={escaneando ? detenerCamara : abrirCamara}>{escaneando ? "Detener cámara" : "Abrir cámara"}</MobileAction>
        <p className="mobile-scanner-camera-hint">Mantené el código dentro del recuadro.</p>
        <div className="manual-code"><label htmlFor="codigo"><FiEdit3 aria-hidden="true" />¿Preferís ingresar el código?</label><p>Escribí el ID de tu viaje para validarlo.</p><div><input id="codigo" inputMode="numeric" value={codigo} onChange={(event) => setCodigo(event.target.value)} placeholder="ID del viaje" /><MobileAction type="button" icon={FiCheck} onClick={() => validarCodigo(codigo)}>Validar</MobileAction></div></div>
      </article>
      {empresaValidada && <article className="available-card"><header className="mobile-scanner-available-heading"><div><span>EMPRESA PRINCIPAL</span><h2>Elegí tu viaje</h2></div><span>{disponibles.length} habilitados</span></header>{disponibles.length === 0 ? <p className="empty compact">No tenés viajes para registrar.</p> : disponibles.filter((viaje) => !disponibles.some((item) => item.estado?.toLowerCase() === "en curso") || viaje.estado?.toLowerCase() === "en curso").map((viaje) => <button type="button" className="mobile-scanner-trip" key={viaje.id_viaje} onClick={() => setSeleccionado(viaje)}><span className="mobile-scanner-trip-top"><span>Viaje #{viaje.id_viaje}</span><MobileStatus state={viaje.estado} /></span><strong><FiNavigation aria-hidden="true" />{viaje.origen} → {viaje.destino}</strong><small>{viaje.estado?.toLowerCase() === "aceptado" ? "Registrar salida" : "Registrar regreso"}<FiArrowRight aria-hidden="true" /></small></button>)}</article>}
      {seleccionado && <div className="modal-backdrop" onMouseDown={() => !procesando && setSeleccionado(null)}><div className="modal-sheet" role="dialog" aria-modal="true" aria-labelledby="scanner-confirm-title" onMouseDown={(event) => event.stopPropagation()}>
        <span>CONTROL DE VIAJE</span><h2 id="scanner-confirm-title">Confirmar {tipo.toLowerCase()}</h2>
        <div className="mobile-scanner-confirm-trip"><span>Viaje #{seleccionado.id_viaje}</span><strong>{seleccionado.origen} → {seleccionado.destino}</strong><MobileStatus state={seleccionado.estado} /></div>
        {feedback?.type === "error" && <MobileFeedback variant="error" role="alert">{feedback.text}</MobileFeedback>}
        <label>Observación opcional<textarea maxLength="100" value={observacion} onChange={(event) => setObservacion(event.target.value)} placeholder="¿Querés agregar algo sobre este control?" aria-describedby="scanner-observation-hint" /></label><p id="scanner-observation-hint" className="mobile-workspace-note">Hasta 100 caracteres.</p>
        <div><MobileAction type="button" tone="neutral" icon={FiX} disabled={procesando} onClick={() => setSeleccionado(null)}>Cancelar</MobileAction><MobileAction type="button" tone="success" icon={FiCheck} onClick={confirmar} disabled={procesando} aria-busy={procesando}>{procesando ? "Guardando..." : "Confirmar"}</MobileAction></div>
      </div></div>}
    </section>
  );
}
