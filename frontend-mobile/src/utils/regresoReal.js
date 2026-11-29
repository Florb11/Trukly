import { formatearHorario } from "./fechaOperativa.js";

export function regresoReal(viaje) {
  const valor = viaje.fecha_regreso_real || (viaje.tiempo_viaje?.estado === "confirmado" ? viaje.tiempo_viaje.regreso : null);
  return valor ? formatearHorario(valor, true) : "Sin registro";
}
