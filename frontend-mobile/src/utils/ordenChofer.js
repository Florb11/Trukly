const fecha = (valor) => {
  const resultado = valor ? Date.parse(valor) : NaN;
  return Number.isFinite(resultado) ? resultado : 0;
};

export function viajesMasRecientes(viajes) {
  // Los viajes históricos sin auditoría conservan un orden estable por alta.
  return [...viajes].sort((a, b) =>
    fecha(b.fecha_asignacion) - fecha(a.fecha_asignacion) || Number(b.id_viaje) - Number(a.id_viaje));
}

export function reportesMasRecientes(reportes) {
  return [...reportes].sort((a, b) =>
    fecha(b.fecha_hora) - fecha(a.fecha_hora) || Number(b.id_reporte) - Number(a.id_reporte));
}

export function registrosMasRecientes(registros) {
  return [...registros].sort((a, b) =>
    fecha(b.fecha_hora) - fecha(a.fecha_hora) || Number(b.id_registro) - Number(a.id_registro));
}
