import DashboardAction from "./DashboardAction";
import StatusBadge from "./StatusBadge";
import { formatearHorarioReporte } from "../utils/fechaOperativa";
import "./DetalleReporteOperadorModal.css";

function DetalleReporteOperadorModal({ reporte, onClose }) {
  if (!reporte) return null;

  return (
    <div className="det-rep-backdrop">
      <div className="det-rep-modal">
        <div className="det-rep-header">
          <div>
            <span>Detalle de reporte</span>
            <h2>Reporte #{reporte.id_reporte}</h2>
            <p>{formatearHorarioReporte(reporte.fecha_hora, true)}</p>
          </div>
          <button aria-label="Cerrar" type="button" className="det-rep-close" onClick={onClose}>×</button>
        </div>

        <div className="det-rep-body">
          <div className="det-rep-section">
            <h3>Datos del reporte</h3>
            <div className="det-rep-grid">
              <div><span>ID</span><p>#{reporte.id_reporte}</p></div>
              <div><span>Fecha y hora</span><p>{formatearHorarioReporte(reporte.fecha_hora, true)}</p></div>
              <div><span>Estado</span><StatusBadge state={reporte.estado} /></div>
              <div><span>Camión</span><p>{reporte.camion_nombre || "Camión sin datos"}</p></div>
              <div><span>Chofer</span><p>{reporte.chofer_nombre || "Chofer sin datos"}</p></div>
              <div>
                <span>Mecánico</span>
                <p>{reporte.Mecanico_Usuario_idUsuario ? reporte.mecanico_nombre || "Mecánico sin datos" : "Sin asignar"}</p>
              </div>
            </div>
          </div>

          {reporte.estado === "cancelado" && reporte.motivo_cancelacion && <div className="det-rep-section"><h3>Motivo de cancelación</h3><p>{reporte.motivo_cancelacion}</p></div>}

          <div className="det-rep-section">
            <h3>Descripción de la falla</h3>
            <div className="det-rep-description"><p>{reporte.descripcion}</p></div>
          </div>

          {reporte.nota_reparacion && (
            <div className="det-rep-section">
              <h3>Nota de reparación</h3>
              <div className="det-rep-description"><p>{reporte.nota_reparacion}</p></div>
            </div>
          )}
        </div>

        <div className="det-rep-footer">
          <DashboardAction action="close" variant="secondary" type="button" className="det-rep-btn" onClick={onClose}>Cerrar</DashboardAction>
        </div>
      </div>
    </div>
  );
}

export default DetalleReporteOperadorModal;
