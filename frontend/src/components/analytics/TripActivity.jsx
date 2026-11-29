import StatusBadge from "../StatusBadge";
import { FiTruck } from "react-icons/fi";
import { activityDate } from "../../utils/analytics";
import { regresoReal } from "../../utils/regresoReal";

export default function TripActivity({ trips, showAssignments = false }) {
  if (!trips.length) return <p className="analytics-empty">Todavía no hay viajes para mostrar.</p>;
  return <ol className="analytics-timeline">{trips.map((trip) => <li key={trip.id_viaje}>
    <span className="analytics-timeline__icon" aria-hidden="true"><FiTruck /></span>
    <div className="analytics-timeline__content"><strong>{trip.origen} → {trip.destino}</strong><p>Viaje #{trip.id_viaje}{showAssignments ? ` · Chofer ${trip.Chofer_Usuario_idUsuario ?? "sin asignar"} · Camión ${trip.Camion_id_camion ?? "sin asignar"}` : ""}</p><small>Salida: {activityDate(trip.fecha_salida)}</small>{!showAssignments && <small>Llegada estimada: {activityDate(trip.fecha_llegada)} · Regreso: {regresoReal(trip)}</small>}</div>
    <StatusBadge state={trip.estado} />
  </li>)}</ol>;
}
