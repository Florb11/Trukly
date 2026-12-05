import PaginacionTabla from "../components/PaginacionTabla";
import useTablaPaginada from "../hooks/useTablaPaginada";
import { hoyOperativo } from "../utils/fechaOperativa";
import DashboardAction from "../components/DashboardAction";
import AnalyticsLoading from "../components/analytics/AnalyticsLoading";
import StatisticsOverview from "../components/analytics/StatisticsOverview";
import MetricCard from "../components/MetricCard";
import StatusBadge from "../components/StatusBadge";
import FormMessage from "../components/FormMessage";
import { useEffect, useState } from "react";
import { FaChartBar, FaChevronLeft, FaChevronRight, FaCheckCircle, FaClipboardCheck, FaExclamationTriangle, FaClock, FaRoute, FaTruck, FaTruckLoading, FaUsers } from "react-icons/fa";
import { fetchConToken } from "../utils/fetchConToken";
import "./OperadorEstadisticasPage.css";

const mesActual = () => {
  return hoyOperativo().slice(0, 7);
};

const cambiarMes = (mes, desplazamiento) => {
  const [anio, numeroMes] = mes.split("-").map(Number);
  const fecha = new Date(anio, numeroMes - 1 + desplazamiento, 1);
  return `${fecha.getFullYear()}-${String(fecha.getMonth() + 1).padStart(2, "0")}`;
};

function OperadorEstadisticasPage({ request = fetchConToken }) {
  const [mes, setMes] = useState(mesActual);
  const [alcance, setAlcance] = useState("todos");
  const [estadisticas, setEstadisticas] = useState(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");
  const [exportando, setExportando] = useState(false);

  useEffect(() => {
    const controlador = new AbortController();
    request(
      `${import.meta.env.VITE_API_URL || "http://localhost:5000"}/api/operador/estadisticas?mes=${mes}&alcance=${alcance}`,
      { method: "GET", signal: controlador.signal }
    ).then((resultado) => {
      if (!resultado || controlador.signal.aborted) return;
      const { respuesta, data } = resultado;
      if (!respuesta.ok) throw new Error(data.mensaje || "Error al cargar estadísticas");
      setEstadisticas(data);
      setCargando(false);
    }).catch((err) => {
      if (controlador.signal.aborted) return;
      setError(err.message);
      setEstadisticas(null);
      setCargando(false);
    });
    return () => controlador.abort();
  }, [mes, alcance, request]);

  const seleccionarMes = (nuevoMes) => {
    if (!nuevoMes || nuevoMes === mes || nuevoMes > mesActual()) return;
    setMes(nuevoMes);
    setCargando(true);
    setError("");
  };

  const descargarPdf = async () => {
    if (!estadisticas || cargando) return;
    setExportando(true);
    setError("");
    try {
      const { exportarEstadisticasOperadorPdf } = await import("../utils/exportOperatorStatisticsPdf");
      await exportarEstadisticasOperadorPdf(estadisticas, mes);
    } catch {
      setError("No se pudo generar el PDF. Intentá nuevamente.");
    } finally {
      setExportando(false);
    }
  };

  const formatearFecha = (fecha) => {
    if (!fecha) return "-";
    const partes = fecha.split("-");
    if (partes.length !== 3) return fecha;
    return `${partes[2]}/${partes[1]}/${partes[0]}`;
  };

  const resumen = estadisticas?.resumen || {};
  const ultimosViajes = estadisticas?.ultimos_viajes || [];
  const ultimosReportes = estadisticas?.ultimos_reportes || [];
  const choferesTop = estadisticas?.choferes_mas_usados || [];
  const camionesTop = estadisticas?.camiones_mas_usados || [];
  const tablaViajes = useTablaPaginada(ultimosViajes, { id: "id_viaje", filtros: [mes, alcance] });
  const tablaReportes = useTablaPaginada(ultimosReportes, { id: "id_reporte", fecha: "fecha_hora", filtros: [mes, alcance] });
  const [anio, numeroMes] = mes.split("-").map(Number);
  const nombreMes = new Intl.DateTimeFormat("es-AR", { month: "long", year: "numeric" }).format(new Date(anio, numeroMes - 1, 1));

  const cards = [
    { label: "Viajes con salida", value: resumen.total_viajes ?? 0, detail: `${resumen.viajes_en_curso ?? 0} en curso`, icon: <FaRoute />, tone: "violet" },
    { label: "Finalizados", value: resumen.viajes_finalizados ?? 0, detail: `${resumen.viajes_cancelados ?? 0} cancelados`, icon: <FaCheckCircle />, tone: "slate" },
    { label: "Pendientes", value: resumen.viajes_pendientes ?? 0, detail: "Sin aceptar", icon: <FaClock />, tone: "amber" },
    { label: "Aceptados", value: resumen.viajes_aceptados ?? 0, detail: "Pendientes de salida", icon: <FaCheckCircle />, tone: "teal" },
    { label: "Reportes activos", value: (resumen.reportes_pendientes ?? 0) + (resumen.reportes_en_revision ?? 0), detail: `${resumen.reportes_resueltos ?? 0} resueltos`, icon: <FaClipboardCheck />, tone: "amber" },
  ];

  return (
    <section className="op-stats-page analytics-page">
      <div className="op-stats-heading trukly-page-heading">
        <div>
          <span>Operador logístico</span>
          <h1>Estadísticas e historiales</h1>
          <p>Consultá viajes con salida y reportes creados en el mes seleccionado.</p>
        </div>
        <div className="op-stats-heading__icon dashboard-heading-icon" aria-hidden="true"><FaChartBar /></div>
      </div>

      <div className="op-stats-periodo">
        <div className="op-viajes-estado-tabs" aria-label="Alcance de estadísticas">
          {[["todos", "Toda la operación"], ["mios", "Creados por mí"]].map(([valor, texto]) => (
            <button key={valor} type="button" aria-pressed={alcance === valor}
              className={`op-viajes-tab ${alcance === valor ? "op-viajes-tab--active" : ""}`}
              onClick={() => { if (alcance !== valor) { setAlcance(valor); setCargando(true); setError(""); } }}>{texto}</button>
          ))}
        </div>
        <div className="op-stats-periodo__selector">
          <button type="button" onClick={() => seleccionarMes(cambiarMes(mes, -1))} aria-label="Mes anterior" title="Mes anterior"><FaChevronLeft /></button>
          <label htmlFor="op-stats-mes">Mes</label>
          <input id="op-stats-mes" type="month" value={mes} max={mesActual()} onChange={(event) => seleccionarMes(event.target.value)} />
          <button type="button" onClick={() => seleccionarMes(cambiarMes(mes, 1))} disabled={mes >= mesActual()} aria-label="Mes siguiente" title="Mes siguiente"><FaChevronRight /></button>
        </div>
        <strong>{nombreMes}</strong>
        <DashboardAction action="download" variant="secondary" type="button" className="op-stats-periodo__pdf" onClick={descargarPdf} disabled={cargando || !estadisticas || exportando}>
           {exportando ? "Preparando PDF..." : "Descargar PDF"}
        </DashboardAction>
      </div>
      <p className="op-stats-periodo__nota">Los estados reflejan la situación actual de los registros del mes, no una foto del cierre mensual. {alcance === "todos" ? "Incluye los viajes de todos los operadores." : "Incluye los viajes que creaste y los reportes de sus camiones."}</p>

      {cargando && <AnalyticsLoading />}
      {error && <FormMessage variant="error">{error}</FormMessage>}
      {!cargando && estadisticas && <>

      <div className="op-stats-summary">
        {cards.map((card) => (
          <MetricCard key={card.label} label={card.label} value={card.value} detail={card.detail} icon={card.icon} tone={card.tone} />
        ))}
      </div>
      <StatisticsOverview summary={resumen} />

      <div className="op-stats-grid">
        <article className="op-stats-section">
          <div className="op-stats-section__header">
            <div><h2>Choferes más usados</h2><span>Top 5 según viajes asignados</span></div>
            <FaUsers />
          </div>
          {choferesTop.length === 0 ? (
            <p className="op-stats-empty">No hay datos disponibles.</p>
          ) : (
            <div className="op-stats-ranking">
              {choferesTop.map((chofer, index) => (
                <div key={chofer.id_usuario} className="op-stats-ranking__item">
                  <div className="op-stats-ranking__pos">{index + 1}</div>
                  <div className="op-stats-ranking__info">
                    <strong>{chofer.nombre} {chofer.apellido}</strong>
                    <span>Chofer</span>
                  </div>
                  <div className="op-stats-ranking__value">
                    <strong>{chofer.total_viajes}</strong>
                    <span>viajes</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </article>

        <article className="op-stats-section">
          <div className="op-stats-section__header">
            <div><h2>Camiones más usados</h2><span>Top 5 según viajes asignados</span></div>
            <FaTruck />
          </div>
          {camionesTop.length === 0 ? (
            <p className="op-stats-empty">No hay datos disponibles.</p>
          ) : (
            <div className="op-stats-ranking">
              {camionesTop.map((camion, index) => (
                <div key={camion.id_camion} className="op-stats-ranking__item">
                  <div className="op-stats-ranking__pos">{index + 1}</div>
                  <div className="op-stats-ranking__info">
                    <strong>{camion.matricula}</strong>
                    <span>{camion.marca} {camion.modelo}</span>
                  </div>
                  <div className="op-stats-ranking__value">
                    <strong>{camion.total_viajes}</strong>
                    <span>viajes</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </article>
      </div>

      <div className="op-stats-grid">
        <article className="op-stats-section">
          <div className="op-stats-section__header">
            <div><h2>Últimos viajes</h2><span>Historial reciente</span></div>
            <FaRoute />
          </div>
          {ultimosViajes.length === 0 ? (
            <p className="op-stats-empty">No hay viajes registrados.</p>
          ) : (
            <ol className="op-stats-history">
              {tablaViajes.filas.map((viaje) => (
                <li key={viaje.id_viaje} className="op-stats-history__item">
                  <div className="op-stats-history__icon"><FaTruckLoading /></div>
                  <div className="op-stats-history__content">
                    <strong>{viaje.origen} → {viaje.destino}</strong>
                    <span>Viaje {viaje.id_viaje} · {viaje.chofer_nombre || "Chofer sin datos"} · {viaje.camion_nombre || "Camión sin datos"}</span>
                    <small>Salida: {formatearFecha(viaje.fecha_salida)}</small>
                  </div>
                  <StatusBadge state={viaje.estado} />
                </li>
              ))}
            </ol>
          )}
          <PaginacionTabla tabla={tablaViajes} nombre="viajes" />
        </article>

        <article className="op-stats-section">
          <div className="op-stats-section__header">
            <div><h2>Últimos reportes</h2><span>Fallas de camiones asignados</span></div>
            <FaClipboardCheck />
          </div>
          {ultimosReportes.length === 0 ? (
            <p className="op-stats-empty">No hay reportes registrados.</p>
          ) : (
            <ol className="op-stats-history">
              {tablaReportes.filas.map((reporte) => (
                <li key={reporte.id_reporte} className="op-stats-history__item">
                  <div className="op-stats-history__icon"><FaExclamationTriangle /></div>
                  <div className="op-stats-history__content">
                    <strong>Reporte {reporte.id_reporte}</strong>
                    <span>{reporte.camion_nombre || "Camión sin datos"} · {reporte.chofer_nombre || "Chofer sin datos"}</span>
                    <small>{reporte.descripcion}</small>
                  </div>
                  <StatusBadge state={reporte.estado} />
                </li>
              ))}
            </ol>
          )}
          <PaginacionTabla tabla={tablaReportes} nombre="reportes" />
        </article>
      </div>
      </>}
    </section>
  );
}

export default OperadorEstadisticasPage;
