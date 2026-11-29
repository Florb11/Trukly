import { useState } from "react";
import "./ContactSection.css";
import "./LandingUI.css";
import FormInput from "./FormInput";
import FormMessage from "./FormMessage";
import { showFormValidation } from "../utils/formValidation";

function ContactSection() {
  const [formulario, setFormulario] = useState({
    nombre: "",
    apellido: "",
    email: "",
    empresa: "",
    mensaje: "",
  });
  const [enviando, setEnviando] = useState(false);
  const [respuesta, setRespuesta] = useState({ tipo: "", texto: "" });

  const handleChange = (e) => {
    setFormulario({
      ...formulario,
      [e.target.name]: e.target.value,
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setRespuesta({ tipo: "", texto: "" });
    setEnviando(true);

    try {
      const resultado = await fetch(`${import.meta.env.VITE_API_URL || "http://localhost:5000"}/api/contacto`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(formulario),
      });

      const data = await resultado.json();

      if (!resultado.ok) {
        throw new Error(data.mensaje || "No se pudo enviar la consulta.");
      }

      setRespuesta({ tipo: "exito", texto: data.mensaje });
      setFormulario({
        nombre: "",
        apellido: "",
        email: "",
        empresa: "",
        mensaje: "",
      });
    } catch (error) {
      setRespuesta({
        tipo: "error",
        texto: error.message || "No se pudo conectar con el backend.",
      });
    } finally {
      setEnviando(false);
    }
  };

  return (
    <section id="contacto" className="contact-section">
      <div className="contact-info">
        <span className="landing-section-label">Contacto</span>
        <h2>¿Querés conocer más sobre Trukly?</h2>
        <p>
          Dejanos tus datos y nos comunicamos para contarte cómo la plataforma
          puede ayudar a organizar la gestión logística de tu equipo.
        </p>

        <ul>
          <li>Centralización de viajes, choferes y camiones</li>
          <li>Seguimiento de reportes de falla</li>
          <li>Gestión de roles y usuarios</li>
        </ul>
      </div>

      <form className="contact-form" onSubmit={handleSubmit} aria-busy={enviando}
        onInvalid={(event) => showFormValidation(event, (texto) => setRespuesta({ tipo: "error", texto }))}>
        <div className="contact-form-heading">
          <h3>Hablemos de tu flota</h3>
          <p>Contanos qué necesita tu equipo y encontremos el plan para vos.</p>
        </div>
        <FormMessage variant={respuesta.tipo === "exito" ? "success" : "error"}>{respuesta.texto}</FormMessage>
        <div className="contact-row">
          <label>
            <span>Nombre</span>
            <FormInput
              type="text"
              name="nombre"
              value={formulario.nombre}
              onChange={handleChange}
              placeholder="Tu nombre"
              autoComplete="given-name"
              maxLength={60}
              required
            />
          </label>
          <label>
            <span>Apellido</span>
            <FormInput
              type="text"
              name="apellido"
              value={formulario.apellido}
              onChange={handleChange}
              placeholder="Tu apellido"
              autoComplete="family-name"
              maxLength={60}
              required
            />
          </label>
        </div>

        <label>
          <span>Correo electrónico</span>
          <FormInput
            type="email"
            name="email"
            value={formulario.email}
            onChange={handleChange}
            placeholder="nombre@empresa.com"
            autoComplete="email"
            maxLength={120}
            required
          />
        </label>
        <label>
          <span>Empresa</span>
          <FormInput
            type="text"
            name="empresa"
            value={formulario.empresa}
            onChange={handleChange}
            placeholder="Nombre de la empresa"
            autoComplete="organization"
            maxLength={100}
          />
        </label>
        <label>
          <span>Mensaje</span>
          <FormInput
            as="textarea"
            name="mensaje"
            value={formulario.mensaje}
            onChange={handleChange}
            placeholder="Contanos qué querés mejorar"
            rows="4"
            maxLength={800}
            required
          />
        </label>

        <button type="submit" className="landing-pill-button contact-submit" disabled={enviando}>
          {enviando ? "Enviando..." : "Enviar consulta"}
        </button>
      </form>
    </section>
  );
}

export default ContactSection;
