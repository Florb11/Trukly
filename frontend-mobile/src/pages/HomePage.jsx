import { useEffect, useState } from "react";
import { FiArrowRight, FiClock, FiFileText, FiMapPin, FiNavigation, FiTool, FiTruck } from "react-icons/fi";
import { FaQrcode } from "react-icons/fa";
import { MobileMetric, MobileStatus } from "../components/MobileAction";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { apiFetch } from "../utils/api";
import { viajesMasRecientes } from "../utils/ordenChofer";

export default function HomePage() {
  const { usuario } = useAuth();
  const [viajes, setViajes] = useState([]);
  const [cargando, setCargando] = useState(true);

  useEffect(() => {
    const id = requestAnimationFrame(async () => {
      const result = await apiFetch("/api/choferes/mis-viajes");
      if (result?.response.ok) setViajes(viajesMasRecientes(Array.isArray(result.data) ? result.data : []));
      setCargando(false);
    });
    return () => cancelAnimationFrame(id);
  }, []);

  const enCurso = viajes.find((viaje) => viaje.estado?.toLowerCase() === "en curso");
  const activo = enCurso || viajes.find((viaje) => viaje.estado?.toLowerCase() === "aceptado");
  const pendientes = viajes.filter((viaje) => viaje.estado?.toLowerCase() === "pendiente").length;

  return (
    <section className="page-stack mobile-workspace">
      <header className="page-heading mobile-workspace-heading"><span>TU OPERACIÓN</span><h1>Hola, {usuario?.nombre || "Chofer"}</h1><p>Todo listo para tu próximo recorrido.</p></header>
      <div className="mobile-metrics">
        <MobileMetric value={cargando ? "—" : viajes.length} label="Viajes asignados" icon={FiTruck} />
        <MobileMetric value={cargando ? "—" : pendientes} label="Pendientes" icon={FiClock} tone="amber" />
      </div>
      <article className="mobile-current-trip">
        <header><span><FiNavigation aria-hidden="true" />Tu viaje actual</span><Link to="/viajes">Ver todos <FiArrowRight aria-hidden="true" /></Link></header>
        {cargando ? <p className="mobile-workspace-loading" role="status">Buscando tu próxima ruta…</p> : activo ? <>
          <div className="mobile-current-trip-state"><small>Viaje #{activo.id_viaje}</small><MobileStatus state={enCurso ? "en curso" : "aceptado"} /></div>
          <div className="mobile-trip-route"><div><FiMapPin aria-hidden="true" /><div><small>Origen</small><h2>{activo.origen}</h2></div></div><div><FiNavigation aria-hidden="true" /><div><small>Destino</small><h2>{activo.destino}</h2></div></div></div>
          {!enCurso && <p className="mobile-workspace-note">Pendiente de registrar la salida.</p>}
        </> : <div className="mobile-workspace-empty"><span><FiTruck aria-hidden="true" /></span><h2>No hay un viaje en curso</h2><p>{pendientes ? "Tenés viajes pendientes para aceptar en Mis viajes." : "Tu próxima asignación aparecerá acá."}</p></div>}
      </article>
      <Link className="mobile-scan-card" to="/escanear"><span><FaQrcode aria-hidden="true" /></span><div><strong>Registrá tu recorrido</strong><p>Escaneá el punto de control para registrar salida o regreso.</p></div><FiArrowRight aria-hidden="true" /></Link>
      <section className="mobile-shortcuts" aria-label="Accesos rápidos"><Link to="/historial"><FiFileText aria-hidden="true" /><div><strong>Mi historial</strong><span>Salidas y regresos</span></div><FiArrowRight aria-hidden="true" /></Link><Link to="/fallas"><FiTool aria-hidden="true" /><div><strong>Reportes de falla</strong><span>Novedades de tu unidad</span></div><FiArrowRight aria-hidden="true" /></Link></section>
    </section>
  );
}
