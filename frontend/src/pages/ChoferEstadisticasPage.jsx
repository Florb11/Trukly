import { hoyOperativo } from "../utils/fechaOperativa";
import AnalyticsLoading from "../components/analytics/AnalyticsLoading";
import StatisticsOverview from "../components/analytics/StatisticsOverview";
import MetricCard from "../components/MetricCard";
import StatusBadge from "../components/StatusBadge";
import FormMessage from "../components/FormMessage";
import HorasViajeResumen from "../components/HorasViajeResumen";
import { useEffect, useState } from "react";
import {
  FaChartBar,
  FaClipboardCheck,
  FaExclamationTriangle,
  FaRoute,
  FaTruckLoading,
} from "react-icons/fa";
import { fetchConToken } from "../utils/fetchConToken";
import "./ChoferEstadisticasPage.css";

function ChoferEstadisticasPage({ request = fetchConToken }) {
  const [mes, setMes] = useState(() => hoyOperativo().slice(0, 7));
  const [estadisticas, setEstadisticas] = useState(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const controlador = new AbortController();
    request(
      `${import.meta.env.VITE_API_URL || "http://localhost:5000"}/api/choferes/estadisticas?mes=${mes}`,
      { method: "GET", signal: controlador.signal }
    ).then((resultado) => {
      if (!resultado || controlador.signal.aborted) return;
      if (!resultado.respuesta.ok) throw new Error(resultado.data.mensaje || "Error al cargar estadísticas");
      setEstadisticas(resultado.data);
      setError("");
      setCargando(false);
    }).catch((errorCarga) => {
      if (controlador.signal.aborted) return;
      setError(errorCarga.message);
      setCargando(false);
    });
    return () => controlador.abort();
  }, [mes, request]);

  const formatearFecha = (fecha) => {
    if (!fecha) return "-";
    const partes = fecha.split("-");
    if (partes.length !== 3) return fecha;
    return `${partes[2]}/${partes[1]}/${partes[0]}`;
  };

  const resumen = estadisticas?.resumen || {};
  const ultimosViajes = estadisticas?.ultimos_viajes || [];
  const ultimosReportes = estadisticas?.ultimos_reportes || [];

  const cards = [
    { label: "Viajes totales", value: resumen.total_viajes ?? 0, detail: `${resumen.viajes_en_curso ?? 0} en curso`, icon: <FaRoute />, tone: "violet" },
    { label: "Finalizados", value: resumen.viajes_finalizados ?? 0, detail: `${resumen.viajes_cancelados ?? 0} cancelados`, icon: <FaTruckLoading />, tone: "slate" },
    { label: "Pendientes", value: resumen.viajes_pendientes ?? 0, detail: `${resumen.viajes_aceptados ?? 0} aceptados, sin iniciar`, icon: <FaClipboardCheck />, tone: "amber" },
    { label: "Reportes activos", value: (resumen.reportes_pendientes ?? 0) + (resumen.reportes_en_revision ?? 0), detail: `${resumen.reportes_resueltos ?? 0} resueltos`, icon: <FaExclamationTriangle />, tone: "amber" },
  ];

  return (
    <section className="ch-stats-page analytics-page">
      <div className="ch-stats-heading trukly-page-heading">
        <div>
          <span>Chofer</span>
          <h1>Mis estadísticas</h1>
          <p>Resumen de tu actividad: viajes realizados y reportes de falla enviados.</p>
        </div>
        <div className="ch-stats-heading__icon"><FaChartBar /></div>
      </div>

      <div className="ch-stats-periodo"><label htmlFor="chofer-horas-mes">Mes de horas en viaje</label><input id="chofer-horas-mes" type="month" disabled={cargando} value={mes} onChange={(event) => { if (event.target.value && event.target.value !== mes) { setCargando(true); setMes(event.target.value); } }} /><span>El historial reciente muestra tu actividad general.</span></div>
      {cargando && <AnalyticsLoading />}
      {error && <FormMessage variant="error">{error}</FormMessage>}
      {!cargando && !error && estadisticas && <>
      <div className="analytics-section-heading"><div><h2>Resumen mensual</h2><p>Horas y controles del mes seleccionado</p></div></div><HorasViajeResumen horas={estadisticas.horas_viaje} destacado />
      <div className="analytics-section-heading"><div><h2>Actividad general</h2><p>Historial acumulado de tu cuenta</p></div></div>
      <div className="ch-stats-summary">
        {cards.map((card) => (
          <MetricCard key={card.label} label={card.label} value={card.value} detail={card.detail} icon={card.icon} tone={card.tone} />
        ))}
      </div>
      <StatisticsOverview summary={resumen} />

      <div className="ch-stats-grid">
        <article className="ch-stats-section">
          <div className="ch-stats-section__header">
            <div><h2>Últimos viajes</h2><span>Historial reciente</span></div>
            <FaRoute />
          </div>
          {ultimosViajes.length === 0 ? (
            <p className="ch-stats-empty">No tenés viajes registrados.</p>
          ) : (
            <ol className="ch-stats-history">
              {ultimosViajes.map((viaje) => (
                <li key={viaje.id_viaje} className="ch-stats-history__item">
                  <div className="ch-stats-history__icon"><FaTruckLoading /></div>
                  <div className="ch-stats-history__content">
                    <strong>{viaje.origen} → {viaje.destino}</strong>
                    <span>Viaje #{viaje.id_viaje} · {viaje.camion_nombre || "Camión sin datos"}</span>
                    <small>Salida: {formatearFecha(viaje.fecha_salida)}</small>
                  </div>
                  <StatusBadge state={viaje.estado} />
                </li>
              ))}
            </ol>
          )}
        </article>

        <article className="ch-stats-section">
          <div className="ch-stats-section__header">
            <div><h2>Últimos reportes</h2><span>Fallas enviadas</span></div>
            <FaClipboardCheck />
          </div>
          {ultimosReportes.length === 0 ? (
            <p className="ch-stats-empty">No tenés reportes registrados.</p>
          ) : (
            <ol className="ch-stats-history">
              {ultimosReportes.map((reporte) => (
                <li key={reporte.id_reporte} className="ch-stats-history__item">
                  <div className="ch-stats-history__icon"><FaExclamationTriangle /></div>
                  <div className="ch-stats-history__content">
                    <strong>Reporte {reporte.id_reporte}</strong>
                    <span>{reporte.camion_nombre || "Camión sin datos"}</span>
                    <small>{reporte.descripcion}</small>
                  </div>
                  <StatusBadge state={reporte.estado} />
                </li>
              ))}
            </ol>
          )}
        </article>
      </div>
      </>}
    </section>
  );
}

export default ChoferEstadisticasPage;
