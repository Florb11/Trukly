import DashboardAction from "./DashboardAction";
import StatusBadge from "./StatusBadge";
import FormMessage from "./FormMessage";
import { useState, useEffect } from "react";
import "./GestionarReporteModal.css";
import { fetchConToken } from "../utils/fetchConToken";
import { operacionGestionReporte } from "../utils/gestionReporte";

function GestionarReporteModal({ reporte, onClose, onActualizado }) {
  const [mecanicos, setMecanicos] = useState([]);
  const [tab, setTab] = useState("estado");
  const [nuevoEstado, setNuevoEstado] = useState(reporte.estado || "pendiente");
  const [idMecanico, setIdMecanico] = useState(String(reporte.Mecanico_Usuario_idUsuario || ""));
  const [error, setError] = useState("");
  const [guardando, setGuardando] = useState(false);

  useEffect(() => {
    let vigente = true;
    const cargarMecanicos = async () => {
      try {
        const resultado = await fetchConToken(`${import.meta.env.VITE_API_URL || "http://localhost:5000"}/api/operador/mecanicos`, { method: "GET" });
        if (!resultado || !vigente) return;
        const { respuesta, data } = resultado;
        if (!respuesta.ok) throw new Error(data.mensaje || "No pudimos cargar los mecánicos activos.");
        setMecanicos(Array.isArray(data) ? data : []);
      } catch (err) {
        if (vigente) setError(err.message || "No pudimos cargar los mecánicos activos.");
      }
    };
    cargarMecanicos();
    return () => { vigente = false; };
  }, []);

  const guardar = async () => {
    if (guardando) return;
    setError("");
    try {
      const { ruta, datos } = operacionGestionReporte({ tab, estado: nuevoEstado, idMecanico });
      setGuardando(true);
      const resultado = await fetchConToken(
        `${import.meta.env.VITE_API_URL || "http://localhost:5000"}/api/reportes/${reporte.id_reporte}/${ruta}`,
        {
          method: "PUT",
          body: JSON.stringify(datos),
        }
      );
      if (!resultado) return;
      const { respuesta, data } = resultado;
      if (!respuesta.ok) throw new Error(data.mensaje || "No pudimos guardar los cambios del reporte.");
      onActualizado();
    } catch (err) {
      setError(err.message);
    } finally {
      setGuardando(false);
    }
  };

  const selectorMecanico = (
    <div className="gestionar-field">
      <label htmlFor="gestion-reporte-mecanico">Seleccioná un mecánico</label>
      <select id="gestion-reporte-mecanico" value={idMecanico} disabled={guardando}
        onChange={(e) => { setIdMecanico(e.target.value); setError(""); }}>
        <option value="">-- Elegir mecánico --</option>
        {mecanicos.map((m) => (
          <option key={m.id_usuario} value={m.id_usuario}>
            #{m.id_usuario} — {m.nombre} {m.apellido} ({m.especialidad})
          </option>
        ))}
      </select>
      <p>Al guardar, el mecánico quedará asignado y el reporte pasará a En revisión.</p>
    </div>
  );

  return (
    <div className="gestionar-backdrop">
      <div className="gestionar-modal">
        <div className="gestionar-header">
          <div>
            <span>Gestionar reporte</span>
            <h2>Reporte #{reporte.id_reporte}</h2>
            <p>Estado actual: <StatusBadge state={reporte.estado} /></p>
          </div>
          <button aria-label="Cerrar" type="button" className="gestionar-close" disabled={guardando} onClick={onClose}>×</button>
        </div>

        <div className="gestionar-tabs">
          <button
            type="button"
            disabled={guardando}
            className={`gestionar-tab ${tab === "estado" ? "gestionar-tab--active" : ""}`}
            onClick={() => { setTab("estado"); setError(""); }}
          >
            Cambiar estado
          </button>
          <button
            type="button"
            disabled={guardando}
            className={`gestionar-tab ${tab === "mecanico" ? "gestionar-tab--active" : ""}`}
            onClick={() => { setTab("mecanico"); setError(""); }}
          >
            Asignar mecánico
          </button>
        </div>

        <div className="gestionar-body">
          {error && <FormMessage variant="error">{error}</FormMessage>}

          {tab === "estado" && (
            <div className="gestionar-field">
              <label>Nuevo estado</label>
              <select value={nuevoEstado} disabled={guardando} onChange={(e) => { setNuevoEstado(e.target.value); setError(""); }}>
                {!reporte.Mecanico_Usuario_idUsuario && (
                  <option value="pendiente">Pendiente</option>
                )}
                <option value="en revision">En revisión</option>
                <option value="cancelado">Cancelado</option>
              </select>
            </div>
          )}

          {(tab === "mecanico" || nuevoEstado === "en revision") && selectorMecanico}
        </div>

        <div className="gestionar-footer">
          <DashboardAction action="back" variant="secondary" type="button" className="gestionar-btn gestionar-btn--cancelar" disabled={guardando} onClick={onClose}>Cancelar</DashboardAction>
          <DashboardAction action="status" variant="primary"
            type="button"
            className="gestionar-btn gestionar-btn--guardar"
            disabled={guardando}
            onClick={guardar}
          >
            {guardando ? "Guardando…" : tab === "estado" ? "Guardar estado" : "Asignar mecánico"}
          </DashboardAction>
        </div>
      </div>
    </div>
  );
}

export default GestionarReporteModal;
