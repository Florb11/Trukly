import { useEffect, useState } from "react";
import {
  FiActivity, FiBell, FiCheck, FiCheckCircle, FiChevronRight,
  FiGrid, FiMapPin, FiPause, FiPlay, FiTool, FiTruck, FiUsers,
} from "react-icons/fi";
import logoTrukly from "../assets/logo-truklynav.png";
import "./HeroDashboardPreview.css";

const scenes = [
  { label: "Asigná viajes", icon: FiUsers, title: "Viaje asignado", description: "Chofer y camión listos para salir.", status: "Aceptado" },
  { label: "Seguí cada estado", icon: FiTruck, title: "Viaje en curso", description: "El chofer actualizó el estado del viaje.", status: "En curso" },
  { label: "Gestioná reportes", icon: FiTool, title: "Reporte registrado", description: "Una falla informada, lista para revisar.", status: "En curso" },
];
const activity = [38, 62, 46, 82, 65, 94, 72];
const days = ["L", "M", "M", "J", "V", "S", "D"];

function HeroDashboardPreview() {
  const [sceneIndex, setSceneIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(
    () => window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  const playing = !paused && !reducedMotion;
  const scene = scenes[sceneIndex];
  const NotificationIcon = scene.icon;

  useEffect(() => {
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    const handleChange = (event) => setReducedMotion(event.matches);
    preference.addEventListener("change", handleChange);
    return () => preference.removeEventListener("change", handleChange);
  }, []);

  useEffect(() => {
    if (!playing) return;
    const timeout = window.setTimeout(() => setSceneIndex((index) => (index + 1) % scenes.length), 5200);
    return () => window.clearTimeout(timeout);
  }, [sceneIndex, playing]);

  return (
    <div className="hero-demo" data-playing={playing}>
      <div className="hero-demo-glow" aria-hidden="true" />
      <div className="hero-demo-window">
        <div className="hero-demo-windowbar">
          <div className="hero-demo-windowdots" aria-hidden="true"><i /><i /><i /></div>
          <span>trukly / tu operación</span>
        </div>
        <div className="hero-demo-app">
          <div className="hero-demo-sidebar" aria-hidden="true">
            <img src={logoTrukly} alt="" />
            <span className="hero-demo-nav-active"><FiGrid /></span>
            <span><FiTruck /></span><span><FiUsers /></span><span><FiTool /></span>
            <span className="hero-demo-sidebar-bottom"><FiActivity /></span>
          </div>
          <div className="hero-demo-workspace">
            <div className="hero-demo-main">
            <header className="hero-demo-header">
              <div><span>Tu flota, en una sola vista</span><h2>Panel de operaciones</h2></div>
              <div className="hero-demo-profile" aria-hidden="true"><FiBell /><span>TL</span></div>
            </header>
            <div className="hero-demo-metrics">
              <div><span><FiTruck /> Camiones</span><strong>24<small>unidades</small></strong></div>
              <div className={sceneIndex === 1 ? "hero-demo-metric-active" : ""}>
                <span><FiMapPin /> En curso</span><strong>{sceneIndex === 0 ? "11" : "12"}<small>viajes</small></strong>
              </div>
              <div className={sceneIndex === 2 ? "hero-demo-metric-active" : ""}>
                <span><FiTool /> Reportes</span><strong>{sceneIndex === 2 ? "03" : "02"}<small>por revisar</small></strong>
              </div>
            </div>
            <div className="hero-demo-charts">
              <div className="hero-demo-chart">
                <div className="hero-demo-card-heading"><h3>Actividad de viajes</h3><span>Esta semana</span></div>
                <div className="hero-demo-bars" aria-label="Ejemplo de actividad semanal de viajes">
                  {activity.map((height, index) => (
                    <div key={index}>
                      <div className="hero-demo-bar-track"><i style={{ "--bar-height": `${height}%`, "--bar-delay": `${index * 80}ms` }} /></div>
                      <span>{days[index]}</span>
                    </div>
                  ))}
                </div>
              </div>
              <div className="hero-demo-fleet">
                <h3>Estado de flota</h3>
                <div className="hero-demo-ring"><div><strong>24</strong><span>camiones</span></div></div>
                <div className="hero-demo-legend"><span>20 operativos</span><span>4 en taller</span></div>
              </div>
            </div>
            <div className="hero-demo-detail" key={sceneIndex}>
              <div className="hero-demo-card-heading">
                <h3>{sceneIndex === 2 ? "Último reporte" : "Viajes recientes"}</h3>
                <span>{sceneIndex === 2 ? "Mantenimiento" : "Operación"}</span>
              </div>
              {sceneIndex === 2 ? (
                <div className="hero-demo-report">
                  <span className="hero-demo-report-icon"><FiTool /></span>
                  <div><strong>Revisión del sistema de frenos</strong><span>Unidad TRK-012 · Informado por el chofer</span></div>
                  <span className="hero-demo-status hero-demo-status--warning">Pendiente</span>
                </div>
              ) : (
                <div className="hero-demo-trips">
                  <div className="hero-demo-trip hero-demo-trip--highlight">
                    <span className="hero-demo-trip-icon"><FiTruck /></span>
                    <div><strong>Buenos Aires <FiChevronRight /> Rosario</strong><span>Martín G. · TRK-008</span></div>
                    <span className={`hero-demo-status ${sceneIndex === 1 ? "hero-demo-status--moving" : ""}`}>{scene.status}</span>
                  </div>
                  <div className="hero-demo-trip">
                    <span className="hero-demo-trip-icon"><FiCheck /></span>
                    <div><strong>Córdoba <FiChevronRight /> Mendoza</strong><span>Lucía R. · TRK-015</span></div>
                    <span className="hero-demo-status hero-demo-status--done">Finalizado</span>
                  </div>
                </div>
              )}
            </div>
            </div>
            <div className="hero-demo-notification" key={`notification-${sceneIndex}`}>
              <span className="hero-demo-notification-icon"><NotificationIcon /></span>
              <div><strong>{scene.title}</strong><span>{scene.description}</span></div>
              <FiCheckCircle className="hero-demo-notification-check" aria-hidden="true" />
            </div>
          </div>
        </div>
      </div>
      <div className="hero-demo-controls">
        <div className="hero-demo-scenes" role="group" aria-label="Funciones de la demostración">
          {scenes.map((item, index) => (
            <button key={item.label} type="button" aria-pressed={sceneIndex === index} onClick={() => setSceneIndex(index)}>
              <span className="hero-demo-scene-dot" aria-hidden="true" />{item.label}
            </button>
          ))}
        </div>
        {!reducedMotion && (
          <button className="hero-demo-pause" type="button" onClick={() => setPaused(!paused)}
            aria-label={paused ? "Reanudar animación del panel" : "Pausar animación del panel"}>
            {paused ? <FiPlay /> : <FiPause />}
          </button>
        )}
      </div>
    </div>
  );
}
export default HeroDashboardPreview;
