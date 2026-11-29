import DashboardAction from "./DashboardAction";
import FormMessage from "./FormMessage";
import { useState } from "react";
import "./CancelarViajeModal.css";
import { fetchConToken } from "../utils/fetchConToken";

function CancelarViajeModal({ viaje, onClose, onActualizado }) {
  const [motivo, setMotivo] = useState("");
  const [error, setError] = useState("");

  const confirmar = async () => {
    if (!motivo.trim()) {
      setError("El motivo es obligatorio.");
      return;
    }
    setError("");
    try {
      const resultado = await fetchConToken(
        `${import.meta.env.VITE_API_URL || "http://localhost:5000"}/api/operador/viajes/${viaje.id_viaje}/cancelar`,
        {
          method: "PUT",
          body: JSON.stringify({ motivo }),
        }
      );
      if (!resultado) return;
      const { respuesta, data } = resultado;
      if (!respuesta.ok) throw new Error(data.mensaje || "Error al cancelar");
      onActualizado();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="cancelar-modal-backdrop">
      <div className="cancelar-modal" onClick={(e) => e.stopPropagation()}>
        <div className="cancelar-modal__header">
          <div>
            <p className="cancelar-modal__kicker">Cancelar operación</p>
            <h2>Viaje #{viaje.id_viaje}</h2>
          </div>
          <button aria-label="Cerrar" className="cancelar-modal__close" onClick={onClose}>×</button>
        </div>

        <div className="cancelar-modal__body">
          <FormMessage variant="warning" announce={false}>
            Esta acción no se puede deshacer. El viaje quedará cancelado.
          </FormMessage>

          {error && <FormMessage variant="error">{error}</FormMessage>}

          <div className="cancelar-modal__field">
            <label>Motivo de cancelación</label>
            <textarea
              rows={4}
              value={motivo}
                maxLength={181}
              onChange={(e) => setMotivo(e.target.value)}
              placeholder="Explicá el motivo de la cancelación..."
            />
          </div>
        </div>

        <div className="cancelar-modal__footer">
          <DashboardAction action="back" variant="secondary" className="cancelar-modal__btn cancelar-modal__btn--volver" onClick={onClose}>Volver</DashboardAction>
          <DashboardAction action="cancel" variant="danger" className="cancelar-modal__btn cancelar-modal__btn--confirmar" onClick={confirmar}>Confirmar cancelación</DashboardAction>
        </div>
      </div>
    </div>
  );
}

export default CancelarViajeModal;