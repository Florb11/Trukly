import PaginacionTabla from "./PaginacionTabla";
import useTablaPaginada from "../hooks/useTablaPaginada";
import MetricCard from "./MetricCard";
import MaintenanceCount from "./MaintenanceCount";
import { useEffect, useRef } from "react";
import StatusBadge from "./StatusBadge";
import FormMessage from "./FormMessage";
import {
  FaCheckCircle,
  FaClock,
  FaTimes,
  FaTools,
  FaTruck,
  FaWrench,
} from "react-icons/fa";
import "./MecanicoMantenimientoModal.css";

function MecanicoMantenimientoModal({
  abierto,
  onCerrar,
  detalle,
  cargando,
  error,
}) {
  const dialogRef = useRef(null);
  const closeRef = useRef(null);
  useEffect(() => {
    if (!abierto) return;
    const previousFocus = document.activeElement;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();
    const onKeyDown = (event) => {
      if (event.key === "Escape") onCerrar();
      if (event.key === "Tab") {
        const controls = [...(dialogRef.current?.querySelectorAll('button:not(:disabled), a[href], input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex="0"]') || [])];
        const first = controls[0], last = controls.at(-1);
        if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
        else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = previousOverflow;
      previousFocus?.focus();
    };
  }, [abierto, onCerrar]);
  const camion = detalle?.camion;
  const reportesPendientes = detalle?.reportes_pendientes || [];
  const reparacionesRealizadas = detalle?.reparaciones_realizadas || [];
  const pendientes = useTablaPaginada(reportesPendientes, { id: "id_reporte", fecha: "fecha_hora", porPagina: 10, filtros: [abierto, camion?.id_camion] });
  const realizadas = useTablaPaginada(reparacionesRealizadas, { id: "id_reporte", fecha: "fecha_resolucion", porPagina: 10, filtros: [abierto, camion?.id_camion] });
  if (!abierto) return null;

  const formatearFecha = (fecha) => {
    if (!fecha) return "-";

    const fechaConvertida = new Date(fecha);

    if (Number.isNaN(fechaConvertida.getTime())) {
      return fecha;
    }

    return fechaConvertida.toLocaleString("es-UY", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const cerrarDesdeFondo = (e) => {
    if (e.target === e.currentTarget) {
      onCerrar();
    }
  };

  return (
    <div
      className="mecanico-mantenimiento-modal-overlay"
      onMouseDown={cerrarDesdeFondo}
    >
      <div ref={dialogRef} className="mecanico-mantenimiento-modal" role="dialog" aria-modal="true" aria-labelledby="maintenance-dialog-title">
        <div className="mecanico-mantenimiento-modal__header">
          <div>
            <span>Historial de la unidad</span>
            <h2 id="maintenance-dialog-title">Mantenimiento del camión</h2>
          </div>

          <button
            ref={closeRef}
            type="button"
            className="mecanico-mantenimiento-modal__close"
            onClick={onCerrar}
            aria-label="Cerrar modal"
          >
            <FaTimes />
          </button>
        </div>

        <div tabIndex={0} className="mecanico-mantenimiento-modal__body" aria-busy={cargando}>
        {cargando ? (
          <FormMessage variant="info" title="Cargando mantenimiento">
            Estamos consultando los reportes y las reparaciones de esta unidad.
          </FormMessage>
        ) : error ? (
          <FormMessage variant="error">
            {error}
          </FormMessage>
        ) : (
          <>
            <section className="mecanico-mantenimiento-modal__truck">
              <div className="mecanico-mantenimiento-modal__truck-icon">
                <FaTruck />
              </div>

              <div>
                <span>Unidad #{camion?.id_camion}</span>
                <h3>{camion?.matricula || "Sin matrícula"}</h3>
                <p>
                  {camion?.marca || "-"} {camion?.modelo || ""}
                </p>
              </div>

              <StatusBadge state={camion?.estado} />
            </section>

            <div className="mecanico-mantenimiento-modal__summary">
              <MetricCard label="Reportes pendientes" value={reportesPendientes.length} icon={<FaClock />} tone={reportesPendientes.length ? "amber" : "slate"} />
              <MetricCard label="Reparaciones realizadas" value={reparacionesRealizadas.length} icon={<FaCheckCircle />} tone={reparacionesRealizadas.length ? "teal" : "slate"} />
            </div>

            <div className="mecanico-mantenimiento-modal__sections">
              <section className="mecanico-mantenimiento-modal__section">
                <div className="mecanico-mantenimiento-modal__section-title">
                  <div>
                    <FaTools />
                    <h3>Reparaciones pendientes</h3>
                  </div>

                  <MaintenanceCount value={reportesPendientes.length} kind="pending" />
                </div>

                <div className="mecanico-mantenimiento-modal__list">
                  {reportesPendientes.length === 0 ? (
                    <p className="mecanico-mantenimiento-modal__empty">
                      Este camión no tiene reparaciones pendientes.
                    </p>
                  ) : (
                    pendientes.filas.map((reporte) => (
                      <article
                        className="mecanico-mantenimiento-modal__report"
                        key={reporte.id_reporte}
                      >
                        <div className="mecanico-mantenimiento-modal__report-top">
                          <strong>Reporte #{reporte.id_reporte}</strong>

                          <StatusBadge state={reporte.estado} />
                        </div>

                        <p>{reporte.descripcion}</p>

                        <div className="mecanico-mantenimiento-modal__date">
                          <FaClock />
                          <span>
                            Reportado: {formatearFecha(reporte.fecha_hora)}
                          </span>
                        </div>
                      </article>
                    ))
                  )}
                </div>
                <PaginacionTabla tabla={pendientes} nombre="reportes pendientes" />
              </section>

              <section className="mecanico-mantenimiento-modal__section">
                <div className="mecanico-mantenimiento-modal__section-title">
                  <div>
                    <FaWrench />
                    <h3>Historial de reparaciones</h3>
                  </div>

                  <MaintenanceCount value={reparacionesRealizadas.length} kind="resolved" />
                </div>

                <div className="mecanico-mantenimiento-modal__list">
                  {reparacionesRealizadas.length === 0 ? (
                    <p className="mecanico-mantenimiento-modal__empty">
                      Todavía no hay reparaciones registradas.
                    </p>
                  ) : (
                    realizadas.filas.map((reporte) => (
                      <article
                        className="mecanico-mantenimiento-modal__report mecanico-mantenimiento-modal__report--resolved"
                        key={reporte.id_reporte}
                      >
                        <div className="mecanico-mantenimiento-modal__report-top">
                          <strong>Reporte #{reporte.id_reporte}</strong>

                          <StatusBadge state="resuelto" />
                        </div>

                        <p>{reporte.descripcion}</p>

                        <div className="mecanico-mantenimiento-modal__repair">
                          <strong>Reparación realizada</strong>
                          <p>
                            {reporte.nota_reparacion ||
                              "Sin nota de reparación"}
                          </p>
                        </div>

                        <div className="mecanico-mantenimiento-modal__date">
                          <FaCheckCircle />
                          <span>
                            Resuelto:{" "}
                            {formatearFecha(reporte.fecha_resolucion)}
                          </span>
                        </div>
                      </article>
                    ))
                  )}
                </div>
                <PaginacionTabla tabla={realizadas} nombre="reparaciones" />
              </section>
            </div>
          </>
        )}
        </div>
      </div>
    </div>
  );
}

export default MecanicoMantenimientoModal;
