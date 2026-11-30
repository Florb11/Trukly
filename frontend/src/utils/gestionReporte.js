// El endpoint de asignación del operador guarda el mecánico y pasa el reporte
// a En revisión en una sola transacción, con sus notificaciones correspondientes.
export function operacionGestionReporte({ tab, estado, idMecanico }) {
  if (tab === "mecanico" || estado === "en revision") {
    const id = Number(idMecanico);
    if (!Number.isInteger(id) || id <= 0) {
      throw new Error("Seleccioná un mecánico activo para poner el reporte en revisión.");
    }
    return { ruta: "asignar-mecanico", datos: { Mecanico_Usuario_idUsuario: id } };
  }
  return { ruta: "estado", datos: { estado } };
}
