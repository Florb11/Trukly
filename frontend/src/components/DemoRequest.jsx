import { useId, useRef, useState } from "react";
import { FiX } from "react-icons/fi";
import FormInput from "./FormInput";
import FormMessage from "./FormMessage";
import { showFormValidation } from "../utils/formValidation";
import "./DemoRequest.css";

const ERROR_ENVIO = "No se pudo enviar la solicitud. Intentá nuevamente.";

function DemoRequest() {
  const tituloId = useId();
  const dialogo = useRef(null);
  const campoFlota = useRef(null);
  const [enviando, setEnviando] = useState(false);
  const [respuesta, setRespuesta] = useState(null);

  const abrir = () => {
    if (!enviando) setRespuesta(null);
    dialogo.current.showModal();
    if (!enviando) campoFlota.current.focus();
  };

  const mostrarError = (texto) => setRespuesta({ variante: "error", texto });

  const enviar = async (event) => {
    event.preventDefault();
    if (enviando) return;

    const form = event.currentTarget;
    const datos = new FormData(form);
    const tamanoFlota = Number(datos.get("tamano_flota"));

    if (!Number.isSafeInteger(tamanoFlota) || tamanoFlota < 1) {
      mostrarError("Ingresá una cantidad entera de vehículos mayor que cero.");
      campoFlota.current.focus();
      return;
    }

    setRespuesta(null);
    setEnviando(true);

    try {
      const resultado = await fetch(`${import.meta.env.VITE_API_URL || "http://localhost:5000"}/api/contacto/demo`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tamano_flota: tamanoFlota, email: datos.get("email") }),
      });
      const data = await resultado.json();

      if (resultado.ok && data?.mensaje) {
        form.reset();
        setRespuesta({ variante: "success", texto: data.mensaje });
      } else {
        mostrarError(resultado.status === 400 && data?.mensaje ? data.mensaje : ERROR_ENVIO);
      }
    } catch {
      mostrarError(ERROR_ENVIO);
    } finally {
      setEnviando(false);
    }
  };

  return (
    <>
      <button type="button" className="hero-primary landing-pill-button" aria-haspopup="dialog" onClick={abrir}>
        Solicitar demo
      </button>
      <dialog className="demo-dialog" ref={dialogo} aria-labelledby={tituloId}>
        <header className="demo-dialog__header">
          <h2 id={tituloId}>Solicitar demo</h2>
          <button type="button" className="demo-dialog__close" aria-label="Cerrar" onClick={() => dialogo.current.close()}>
            <FiX aria-hidden="true" />
          </button>
        </header>

        <form className="demo-dialog__form" onSubmit={enviar} onInvalid={(event) => showFormValidation(event, mostrarError)} aria-busy={enviando}>
          <label>
            <span>¿Qué tamaño tiene tu flota?</span>
            <FormInput ref={campoFlota} type="number" name="tamano_flota" min={1} step={1} inputMode="numeric"
              placeholder="Cantidad de vehículos" required disabled={enviando} />
          </label>
          <label>
            <span>Correo electrónico</span>
            <FormInput type="email" name="email" autoComplete="email" maxLength={120}
              placeholder="nombre@empresa.com" required disabled={enviando} />
          </label>

          <FormMessage variant={respuesta?.variante} title={respuesta?.variante === "success" ? "Solicitud enviada" : undefined}>
            {respuesta?.texto}
          </FormMessage>

          <button type="submit" className="landing-pill-button demo-dialog__submit" disabled={enviando}>
            {enviando ? "Enviando..." : "Enviar solicitud"}
          </button>
        </form>
      </dialog>
    </>
  );
}

export default DemoRequest;
