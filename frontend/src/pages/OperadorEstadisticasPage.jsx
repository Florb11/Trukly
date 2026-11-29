import { hoyOperativo } from "../utils/fechaOperativa";
import DashboardAction from "../components/DashboardAction";
import AnalyticsLoading from "../components/analytics/AnalyticsLoading";
import StatisticsOverview from "../components/analytics/StatisticsOverview";
import MetricCard from "../components/MetricCard";
import StatusBadge from "../components/StatusBadge";
import FormMessage from "../components/FormMessage";
import { useEffect, useState } from "react";
import {
  FaChartBar,
  FaChevronLeft,
  FaChevronRight,
  FaCheckCircle,
  FaClipboardCheck,
  FaExclamationTriangle,
  FaFilePdf,
  FaClock,
  FaRoute,
  FaTruck,
  FaTruckLoading,
  FaUsers,
} from "react-icons/fa";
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

const TAMANIO_PAGINA = 10;

function Paginacion({ pagina, total, onChange, nombre }) {
  const totalPaginas = Math.ceil(total / TAMANIO_PAGINA);
  if (totalPaginas <= 1) return null;
  return (
    <nav className="op-stats-pagination" aria-label={`Páginas de ${nombre}`}>
      <button type="button" onClick={() => onChange(pagina - 1)} disabled={pagina === 1} aria-label="Página anterior"><FaChevronLeft /></button>
      <span>Página {pagina} de {totalPaginas}</span>
      <button type="button" onClick={() => onChange(pagina + 1)} disabled={pagina === totalPaginas} aria-label="Página siguiente"><FaChevronRight /></button>
    </nav>
  );
}

function OperadorEstadisticasPage({ request = fetchConToken }) {
  const [mes, setMes] = useState(mesActual);
  const [alcance, setAlcance] = useState("todos");
  const [estadisticas, setEstadisticas] = useState(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");
  const [exportando, setExportando] = useState(false);
  const [paginaViajes, setPaginaViajes] = useState(1);
  const [paginaReportes, setPaginaReportes] = useState(1);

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
    setPaginaViajes(1);
    setPaginaReportes(1);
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
  const viajesVisibles = ultimosViajes.slice((paginaViajes - 1) * TAMANIO_PAGINA, paginaViajes * TAMANIO_PAGINA);
  const reportesVisibles = ultimosReportes.slice((paginaReportes - 1) * TAMANIO_PAGINA, paginaReportes * TAMANIO_PAGINA);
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
              onClick={() => { if (alcance !== valor) { setAlcance(valor); setCargando(true); setError(""); setPaginaViajes(1); setPaginaReportes(1); } }}>{texto}</button>
          ))}
        </div>
        <div className="op-stats-periodo__selector">
          <button type="button" onClick={() => seleccionarMes(cambiarMes(mes, -1))} aria-label="Mes anterior" title="Mes anterior"><FaChevronLeft /></button>
          <label htmlFor="op-stats-mes">Mes</label>
          <input id="op-stats-mes" type="month" value={mes} max={mesActual()} onChange={(event) => seleccionarMes(event.target.value)} />
          <button type="button" onClick={() => seleccionarMes(cambiarMes(mes, 1))} disabled={mes >= mesActual()} aria-label="Mes siguiente" title="Mes siguiente"><FaChevronRight /></button>
        </div>
        <strong>{nombreMes}</strong>
        <DashboardAction variant="secondary" type="button" className="op-stats-periodo__pdf" onClick={descargarPdf} disabled={cargando || !estadisticas || exportando}>
          <FaFilePdf aria-hidden="true" /> {exportando ? "Preparando PDF..." : "Descargar PDF"}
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
                    <span>Chofer #{chofer.id_usuario}</span>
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
              {viajesVisibles.map((viaje) => (
                <li key={viaje.id_viaje} className="op-stats-history__item">
                  <div className="op-stats-history__icon"><FaTruckLoading /></div>
                  <div className="op-stats-history__content">
                    <strong>{viaje.origen} → {viaje.destino}</strong>
                    <span>Viaje {viaje.id_viaje} · Chofer {viaje.Chofer_Usuario_idUsuario} · Camión {viaje.Camion_id_camion}</span>
                    <small>Salida: {formatearFecha(viaje.fecha_salida)}</small>
                  </div>
                  <StatusBadge state={viaje.estado} />
                </li>
              ))}
            </ol>
          )}
          <Paginacion pagina={paginaViajes} total={ultimosViajes.length} onChange={setPaginaViajes} nombre="viajes" />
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
              {reportesVisibles.map((reporte) => (
                <li key={reporte.id_reporte} className="op-stats-history__item">
                  <div className="op-stats-history__icon"><FaExclamationTriangle /></div>
                  <div className="op-stats-history__content">
                    <strong>Reporte {reporte.id_reporte}</strong>
                    <span>Camión {reporte.Camion_id_camion} · Chofer {reporte.Chofer_Usuario_idUsuario}</span>
                    <small>{reporte.descripcion}</small>
                  </div>
                  <StatusBadge state={reporte.estado} />
                </li>
              ))}
            </ol>
          )}
          <Paginacion pagina={paginaReportes} total={ultimosReportes.length} onChange={setPaginaReportes} nombre="reportes" />
        </article>
      </div>
      </>}
    </section>
  );
}

export default OperadorEstadisticasPage;
