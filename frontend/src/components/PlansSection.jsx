import { FiCheck, FiUsers } from "react-icons/fi";
import "./PlansSection.css";
import "./LandingUI.css";

const plans = [
  {
    name: "Básico",
    users: "Hasta 5 usuarios",
    price: "$66.000",
    description: "El primer paso para organizar tu equipo y poner tu operación en marcha.",
    className: "basic",
  },
  {
    name: "Estándar",
    users: "Hasta 10 usuarios",
    price: "$131.000",
    description: "Más lugar para conectar a tu equipo y acompañar el crecimiento de tu flota.",
    className: "standard",
  },
  {
    name: "Avanzado",
    users: "Hasta 30 usuarios",
    price: "$391.000",
    description: "Toda tu operación conectada, con espacio para un equipo más grande.",
    className: "advanced",
  },
  {
    name: "A medida",
    users: "Más de 30 usuarios",
    price: "Conversemos",
    description: "Una propuesta pensada para la escala y las necesidades de tu empresa.",
    className: "custom",
  },
];

const includedFeatures = [
  "Gestión de viajes y flota",
  "Choferes y operadores",
  "Reportes de fallas",
  "Accesos por rol",
];

function PlansSection() {
  return (
    <section id="planes" className="plans-section" aria-labelledby="plans-title">
      <div className="plans-section__inner">
        <div className="plans-section__intro">
          <span className="landing-section-label">Planes</span>
          <h2 id="plans-title">Una opción para cada etapa de tu operación.</h2>
          <p>Elegí el plan según el tamaño de tu equipo. La misma operación conectada, con espacio para crecer.</p>
        </div>

        <div className="plans-section__grid">
          {plans.map((plan) => (
            <article className={`plans-card plans-card--${plan.className}`} key={plan.name}>
              <div className="plans-card__heading">
                <h3>{plan.name}</h3>
                <span className="plans-card__capacity"><FiUsers aria-hidden="true" />{plan.users}</span>
              </div>
              <div className="plans-card__pricing">
                <strong>{plan.price}</strong>
                <span>{plan.className === "custom" ? "Propuesta personalizada" : "Abono por empresa"}</span>
              </div>
              <p className="plans-card__description">{plan.description}</p>
              <div className="plans-card__divider" aria-hidden="true" />
              <ul className="plans-card__features">
                {includedFeatures.map((feature) => (
                  <li key={feature}><span><FiCheck aria-hidden="true" /></span>{feature}</li>
                ))}
              </ul>
              <a href="#contacto" className="plans-card__link" aria-label={`Contactar por el plan ${plan.name}`}>
                {plan.className === "custom" ? "Contactar" : "Consultar plan"}
              </a>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

export default PlansSection;
