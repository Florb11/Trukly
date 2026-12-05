import MobileFeedback from "../components/MobileFeedback";
import { relojOperativo, ZONA_OPERATIVA } from "../utils/fechaOperativa";
import { useEffect, useState } from "react";
import { FiArrowLeft, FiArrowUpRight, FiArrowDownLeft, FiClock, FiMapPin, FiTruck } from "react-icons/fi";
import "../components/MobileWorkspace.css";
import { Link } from "react-router-dom";
import { apiFetch } from "../utils/api";
import { registrosMasRecientes } from "../utils/ordenChofer";

function formatearFecha(fecha) {
  if (!fecha) return { fecha: "-", hora: "-" };
  const reloj = relojOperativo(fecha);
  const valor = new Date(reloj ? `${reloj}-03:00` : "");
  if (Number.isNaN(valor.getTime())) return { fecha, hora: "-" };
  return {
    fecha: valor.toLocaleDateString("es-AR", { timeZone: ZONA_OPERATIVA, day: "2-digit", month: "short", year: "numeric" }),
    hora: valor.toLocaleTimeString("es-AR", { timeZone: ZONA_OPERATIVA, hour: "2-digit", minute: "2-digit" }),
  };
}

export default function HistorialPage() {
  const [registros, setRegistros] = useState([]);
  const [filtro, setFiltro] = useState("todos");
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const id = requestAnimationFrame(async () => {
      const resultado = await apiFetch("/api/choferes/mis-registros");
      if (resultado?.response.ok) {
        setRegistros(registrosMasRecientes(Array.isArray(resultado.data) ? resultado.data : []));
      } else {
        setError(resultado?.data.mensaje || "No se pudo cargar el historial");
      }
      setCargando(false);
    });
    return () => cancelAnimationFrame(id);
  }, []);

  const visibles = registros.filter((registro) => (
    filtro === "todos" || registro.tipo_registro === filtro
  ));

  return (
    <section className="page-stack mobile-workspace mobile-history">
      <header className="page-heading history-heading mobile-workspace-heading">
        <Link to="/viajes" aria-label="Volver a viajes"><FiArrowLeft aria-hidden="true" /></Link>
        <div><span>TRAZABILIDAD</span><h1>Mis movimientos</h1><p>Cada salida y regreso, en un solo lugar.</p></div>
      </header>

      <div className="segmented" aria-label="Filtrar movimientos">
        <button type="button" aria-pressed={filtro === "todos"} className={filtro === "todos" ? "active" : ""} onClick={() => setFiltro("todos")}>Todos</button>
        <button type="button" aria-pressed={filtro === "ingreso"} className={filtro === "ingreso" ? "active" : ""} onClick={() => setFiltro("ingreso")}>Salida</button>
        <button type="button" aria-pressed={filtro === "salida"} className={filtro === "salida" ? "active" : ""} onClick={() => setFiltro("salida")}>Regreso</button>
      </div>

      {error && <MobileFeedback variant="error" role="alert">{error}</MobileFeedback>}
      {cargando ? <p className="empty" role="status">Cargando movimientos...</p> : visibles.length === 0 ? (
        <p className="empty">Todavía no hay movimientos registrados.</p>
      ) : (
        <div className="history-list">
          {visibles.map((registro) => {
            const esIngreso = registro.tipo_registro === "ingreso";
            const fecha = formatearFecha(registro.fecha_hora);
            const Icono = esIngreso ? FiArrowUpRight : FiArrowDownLeft;
            return (
              <article key={registro.id_registro} className={esIngreso ? "check-in" : "check-out"}>
                <div className="history-icon"><Icono aria-hidden="true" /></div>
                <div className="history-content">
                  <div className="history-top"><span>{esIngreso ? "Salida" : "Regreso"}</span><time className="mobile-history-time"><FiClock aria-hidden="true" />{fecha.hora}</time></div>
                  <h2>Viaje #{registro.id_viaje}</h2>
                  <p><FiMapPin aria-hidden="true" /> {registro.origen} → {registro.destino}</p>
                  <div className="history-meta"><span><FiTruck aria-hidden="true" /> {registro.camion_nombre || "Camión sin datos"}</span><time>{fecha.fecha}</time></div>
                  {registro.observacion && <blockquote>{registro.observacion}</blockquote>}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
