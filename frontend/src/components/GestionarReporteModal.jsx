import { useCallback, useRef, useState } from "react";
import { FaClipboardList } from "react-icons/fa";
import CambiarEstadoReporteModal from "./CambiarEstadoReporteModal";
import ConfirmarAccionModal from "./ConfirmarAccionModal";
import { fetchConToken } from "../utils/fetchConToken";
import { operacionGestionReporte } from "../utils/gestionReporte";

function GestionarReporteModal({ reporte, onClose, onActualizado }) {
  const [nuevoEstado, setNuevoEstado] = useState(
    reporte.Mecanico_Usuario_idUsuario && reporte.estado === "pendiente" ? "en revision" : reporte.estado || "pendiente"
  );
  const [idMecanico, setIdMecanico] = useState(String(reporte.Mecanico_Usuario_idUsuario || ""));
  const [motivo, setMotivo] = useState("");
  const [error, setError] = useState("");
  const [guardando, setGuardando] = useState(false);
  const [confirmacion, setConfirmacion] = useState(null);
  const ocupado = useRef(false);
  const cerrarConfirmacion = useCallback(() => setConfirmacion(null), []);

  const enviar = async ({ ruta, datos }) => {
    if (ocupado.current) return;
    ocupado.current = true;
    setGuardando(true);
    setError("");
    try {
      const resultado = await fetchConToken(
        `${import.meta.env.VITE_API_URL || "http://localhost:5000"}/api/reportes/${reporte.id_reporte}/${ruta}`,
        { method: "PUT", body: JSON.stringify(datos), signal: AbortSignal.timeout(20000) }
      );
      if (!resultado) throw new Error("La sesión terminó. Volvé a iniciar sesión.");
      if (!resultado.respuesta.ok) throw new Error(resultado.data.mensaje || "No pudimos guardar los cambios del reporte.");
      setConfirmacion(null);
      onActualizado();
    } finally {
      ocupado.current = false;
      setGuardando(false);
    }
  };

  const guardar = async (event) => {
    event.preventDefault();
    if (ocupado.current) return;
    setError("");
    try {
      const operacion = operacionGestionReporte({ estado: nuevoEstado, idMecanico, motivoCancelacion: motivo });
      if (nuevoEstado === "cancelado") {
        setConfirmacion(operacion);
        return;
      }
      await enviar(operacion);
    } catch (err) {
      setError(err.message);
    }
  };

  return <>
    <CambiarEstadoReporteModal
      perfil="operador" reporte={reporte} nuevoEstado={nuevoEstado}
      errorEstado={error} guardando={guardando}
      onChange={(event) => { setNuevoEstado(event.target.value); setError(""); }}
      idMecanico={idMecanico} onMecanicoChange={setIdMecanico}
      motivo={motivo} onMotivoChange={setMotivo}
      onSubmit={guardar} onClose={() => { if (!ocupado.current) onClose(); }}
    />
    {confirmacion && <ConfirmarAccionModal
      titulo={`Cancelar reporte #${reporte.id_reporte}`}
      textoConfirmar="Sí, cancelar reporte"
      descripcion={<>¿Estás seguro de que querés cancelar este reporte? <strong>{reporte.descripcion}</strong></>}
      identidad={<span>{reporte.camion_nombre || `Camión #${reporte.Camion_id_camion}`}</span>}
      detalle={<>El reporte quedará cancelado. Motivo: <strong>{confirmacion.datos.motivo_cancelacion}</strong></>}
      icono={<FaClipboardList aria-hidden="true" />}
      onClose={cerrarConfirmacion} onConfirm={() => enviar(confirmacion)}
    />}
  </>;
}

export default GestionarReporteModal;
