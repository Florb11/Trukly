// El endpoint de asignación del operador guarda el mecánico y pasa el reporte
// a En revisión en una sola transacción, con sus notificaciones correspondientes.
export function operacionGestionReporte({ estado, idMecanico, motivoCancelacion }) {
  if (estado === "en revision") {
    const id = Number(idMecanico);
    if (!Number.isInteger(id) || id <= 0) {
      throw new Error("Seleccioná un mecánico activo para poner el reporte en revisión.");
    }
    return { ruta: "asignar-mecanico", datos: { Mecanico_Usuario_idUsuario: id } };
  }
  if (estado === "cancelado") {
    const motivo = typeof motivoCancelacion === "string" ? motivoCancelacion.trim() : "";
    if (!motivo || motivo.length > 255) throw new Error("Ingresá un motivo de cancelación de hasta 255 caracteres.");
    return { ruta: "estado", datos: { estado, motivo_cancelacion: motivo } };
  }
  if (estado !== "pendiente") throw new Error("Seleccioná un estado válido.");
  return { ruta: "estado", datos: { estado } };
}
