from db_instance import db
from models.usuario_model import UsuarioModel
from models.viaje_cambio_model import ViajeCambioModel


CAMPOS = ("origen", "destino", "fecha_salida", "fecha_llegada", "recorrido", "estado",
          "Chofer_Usuario_idUsuario", "Camion_id_camion", "observaciones",
          "origen_lat", "origen_lon", "destino_lat", "destino_lon")


def snapshot(viaje):
    return {campo: valor.isoformat() if hasattr(valor, "isoformat") else valor
            for campo in CAMPOS for valor in [getattr(viaje, campo)]}


def registrar(viaje, id_usuario, accion, antes=None, detalle=None):
    anterior = antes or {}
    cambios = {campo: {"antes": anterior.get(campo), "despues": valor}
               for campo, valor in snapshot(viaje).items() if anterior.get(campo) != valor}
    usuario = db.session.get(UsuarioModel, id_usuario)
    nombre = f"{usuario.nombre} {usuario.apellido}".strip() if usuario else "Usuario"
    db.session.add(ViajeCambioModel(id_viaje=viaje.id_viaje, id_usuario=id_usuario,
        actor_nombre=nombre, accion=accion, datos={"cambios": cambios, **(detalle or {})}))


def fechas_asignacion(viajes, id_chofer):
    """Última creación/reasignación a este chofer, sin confundirla con la salida."""
    ids = [viaje.id_viaje for viaje in viajes]
    if not ids:
        return {}
    cambios = ViajeCambioModel.query.filter(
        ViajeCambioModel.id_viaje.in_(ids)
    ).order_by(ViajeCambioModel.fecha_hora.desc(), ViajeCambioModel.id_cambio.desc()).all()
    fechas = {}
    for cambio in cambios:
        asignacion = (cambio.datos or {}).get("cambios", {}).get("Chofer_Usuario_idUsuario", {})
        if str(asignacion.get("despues")) == str(id_chofer) and cambio.id_viaje not in fechas:
            fechas[cambio.id_viaje] = cambio.fecha_hora
    return fechas
