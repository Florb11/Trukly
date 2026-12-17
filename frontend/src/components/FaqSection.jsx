import { useState } from "react";
import { FiChevronDown } from "react-icons/fi";
import "./FaqSection.css";

const preguntas = [
  {
    pregunta: "¿Cómo empiezo a usar Trukly en mi empresa?",
    respuesta: (
      <>Escribinos desde el <a href="#contacto">formulario de contacto</a> para consultar qué plan se ajusta al tamaño de tu equipo.</>
    ),
  },
  {
    pregunta: "¿Quiénes pueden usar Trukly?",
    respuesta: "Administradores, operadores logísticos, choferes y mecánicos. Cada persona tiene acceso a las funciones que necesita según su rol.",
  },
  {
    pregunta: "¿Se puede usar desde el celular?",
    respuesta: "Sí. La app móvil se puede instalar desde el navegador. Los choferes pueden consultar sus viajes y escanear códigos QR, y los mecánicos pueden registrar reparaciones.",
  },
  {
    pregunta: "¿Cómo se registran las salidas y los regresos?",
    respuesta: "El chofer escanea un código QR y confirma el movimiento. Trukly usa los horarios registrados para calcular la duración real del viaje.",
  },
  {
    pregunta: "¿Cómo solicito una cuenta de chofer?",
    respuesta: (
      <>En la pantalla de inicio de sesión, elegí <strong>Solicitá acceso</strong>. Tu solicitud queda pendiente hasta que la apruebe un administrador.</>
    ),
  },
  {
    pregunta: "¿El precio es por usuario o por empresa?",
    respuesta: "El abono es por empresa. Cada plan incluye un cupo de usuarios y, para equipos de más de 30 personas, hay una opción a medida.",
  },
];

function FaqSection() {
  const [preguntaAbierta, setPreguntaAbierta] = useState(null);

  return (
    <section id="preguntas-frecuentes" className="faq-section" aria-labelledby="faq-title">
      <div className="faq-section__inner">
        <h2 id="faq-title">Preguntas frecuentes</h2>
        <div className="faq-section__items">
          {preguntas.map(({ pregunta, respuesta }, indice) => {
            const abierta = preguntaAbierta === indice;
            const respuestaId = `faq-respuesta-${indice}`;

            return (
              <div className="faq-item" key={pregunta}>
                <h3>
                  <button
                    type="button"
                    className="faq-item__toggle"
                    aria-expanded={abierta}
                    aria-controls={respuestaId}
                    onClick={() => setPreguntaAbierta((actual) => (actual === indice ? null : indice))}
                  >
                    {pregunta}
                    <FiChevronDown aria-hidden="true" />
                  </button>
                </h3>
                <p id={respuestaId} className="faq-item__answer" hidden={!abierta}>{respuesta}</p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

export default FaqSection;
