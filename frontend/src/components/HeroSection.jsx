import "./HeroSection.css";
import "./LandingUI.css";
import HeroDashboardPreview from "./HeroDashboardPreview";

function HeroSection() {
  return (
    <section className="hero-section">
      <div className="hero-container">
        <div className="hero-content">
          <span className="hero-badge">Gestión logística para flotas</span>

          <h1>
            Tu flota conectada.
            <span>Tu operación bajo control.</span>
          </h1>

          <p>
            Organizá tus viajes, coordiná choferes y camiones y seguí cada
            reporte desde un mismo panel. Todo lo que necesitás para mantener
            tu operación en movimiento.
          </p>

          <div className="hero-actions">
            <a href="/registro" className="hero-primary landing-pill-button">
              Crear cuenta
            </a>
            <a href="#contacto" className="hero-secondary landing-pill-button landing-pill-button--outline">
              Hablar con el equipo
            </a>
          </div>

          <div className="hero-stats" aria-label="Resumen de funcionalidades">
            <div>
              <strong>Viajes</strong>
              <span>De principio a fin</span>
            </div>
            <div>
              <strong>4 roles</strong>
              <span>Accesos organizados</span>
            </div>
            <div>
              <strong>1 panel</strong>
              <span>Viajes y fallas</span>
            </div>
          </div>
        </div>

        <HeroDashboardPreview />
      </div>
    </section>
  );
}

export default HeroSection;
