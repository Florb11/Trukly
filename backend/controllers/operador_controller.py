from html import unescape
from utils.identificadores import convertir_ids_asignacion
from utils.texto_personal import texto_personal
from types import SimpleNamespace
from services.carga_service import comprobar_capacidad, ErrorCarga
from services.admin_notificacion_service import AdminNotificacionService
import math
from datetime import date, datetime

from flask import g, jsonify, request
from models.mecanico_model import MecanicoModel
from db_instance import db
from utils.app_logger import get_app_logger

from src.Camion import Camion
from src.Usuario import Usuario
from src.Viaje import Viaje
from models.chofer_model import ChoferModel
from services.licencia_service import licencia_vigente, MENSAJE_LICENCIA, MENSAJE_LICENCIA_FECHA
from utils.fecha_operativa import hoy_operativo
from models.camion_model import CamionModel
from models.reporte_model import ReporteModel
from models.operador_model import OperadorModel
from models.viaje_model import ViajeModel
from models.chofer_model import ChoferModel
from models.camion_model import CamionModel
from utils.input_sanitizer import InputSanitizer
from utils.auth_decorators import operador_required, roles_required, admin_required
from services.camion_disponibilidad_service import actualizar_camion_tras_cancelacion
from services.notificacion_service import NotificacionService
from services.viaje_notificacion_service import notificar_cancelacion_chofer
from services.viaje_cambios_service import snapshot, registrar
from models.viaje_cambio_model import ViajeCambioModel

from models.usuario_model import UsuarioModel
from src.Viaje import Viaje

logger = get_app_logger()

ESTADOS_VIAJE_OCUPADO = (
    Viaje.ESTADO_PENDIENTE,
    Viaje.ESTADO_ACEPTADO,
    Viaje.ESTADO_EN_CURSO,
)


class OperadorController:

    @staticmethod
    def _ubicaciones_validas(datos):
        for prefijo in ("origen", "destino"):
            lat_key = f"{prefijo}_lat"
            lon_key = f"{prefijo}_lon"
            if lat_key not in datos and lon_key not in datos:
                continue
            lat = datos.get(lat_key)
            lon = datos.get(lon_key)
            if lat is None or lon is None or not (
                math.isfinite(lat) and math.isfinite(lon)
                and -90 <= lat <= 90 and -180 <= lon <= 180
            ):
                return False
        return True

    @staticmethod
    @admin_required
    def listar_operadores():
        operadores = OperadorModel.query.all()
        return jsonify([operador.to_dict() for operador in operadores])

    @staticmethod
    @roles_required("admin", "operador")
    def obtener_operador(id_usuario):
        usuario = g.usuario_actual
        if usuario.rol == "operador" and usuario.id_usuario != id_usuario:
            return jsonify({"mensaje": "Solo podés consultar tus propios datos de operador"}), 403
        operador = OperadorModel.query.get(id_usuario)
        if operador is None:
            return jsonify({"mensaje": "Operador no encontrado"}), 404
        return jsonify(operador.to_dict())

    @staticmethod
    @admin_required
    def crear_operador():
        cuerpo = request.get_json(silent=True)
        if not isinstance(cuerpo, dict):
            return jsonify({"mensaje": "Los datos del operador no son válidos"}), 400
        id_usuario = cuerpo.get("Usuario_idUsuario")
        texto_id = str(id_usuario)
        if (isinstance(id_usuario, bool) or not texto_id.isascii() or not texto_id.isdigit()
                or len(texto_id) > 10 or not 1 <= int(texto_id) <= 2147483647):
            return jsonify({"mensaje": "El usuario del operador no es válido"}), 400
        datos = InputSanitizer.sanitizar_campos(
            cuerpo,
            campos_texto=["Legajo", "Sector"],
            campos_enteros=["Usuario_idUsuario"],
        )
        for campo in ("Legajo", "Sector"):
            if not datos.get(campo) or len(datos[campo]) > 45:
                return jsonify({"mensaje": f"El campo {campo} es obligatorio y admite hasta 45 caracteres"}), 400
        usuario = db.session.get(UsuarioModel, datos["Usuario_idUsuario"])
        if usuario is None:
            return jsonify({"mensaje": "Usuario no encontrado"}), 404
        if usuario.rol != "operador":
            return jsonify({"mensaje": "El usuario no tiene rol de operador"}), 400
        if db.session.get(OperadorModel, usuario.id_usuario) is not None:
            return jsonify({"mensaje": "Este usuario ya tiene datos de operador"}), 409
        nuevo_operador = OperadorModel(
            Usuario_idUsuario=datos["Usuario_idUsuario"],
            legajo=datos["Legajo"],
            sector=datos["Sector"],
        )
        try:
            db.session.add(nuevo_operador)
            db.session.commit()
        except Exception:
            db.session.rollback()
            logger.exception("No se pudieron guardar los datos del operador")
            return jsonify({"mensaje": "No se pudieron guardar los datos del operador"}), 500
        return (
            jsonify(
                {
                    "mensaje": "Operador creado correctamente",
                    "operador": nuevo_operador.to_dict(),
                }
            ),
            201,
        )

    @staticmethod
    @operador_required
    def listar_viajes():
        operador = g.operador_actual
        try:
            consulta = ViajeModel.query
            if request.args.get("alcance") == "mios":
                consulta = consulta.filter_by(OperadorLogistico_Usuario_idUsuario=operador.id_usuario)
            viajes = consulta.order_by(ViajeModel.id_viaje.desc()).all()
            return jsonify([v.to_dict() for v in viajes]), 200
        except Exception:
            logger.exception(
                f"Error al listar viajes del operador {operador.id_usuario}"
            )
            return jsonify({"mensaje": "Error interno del servidor"}), 500

    @staticmethod
    @roles_required("admin", "operador")
    def historial_viaje(id_viaje):
        if db.session.get(ViajeModel, id_viaje) is None:
            return jsonify({"mensaje": "Viaje no encontrado"}), 404
        cambios = ViajeCambioModel.query.filter_by(id_viaje=id_viaje).order_by(
            ViajeCambioModel.fecha_hora.desc(), ViajeCambioModel.id_cambio.desc()).all()
        return jsonify([c.to_dict() for c in cambios]), 200

    @staticmethod
    @operador_required
    def crear_viaje():
        operador = g.operador_actual

        cuerpo = request.get_json(silent=True)
        try:
            ids_asignacion = convertir_ids_asignacion(cuerpo, ("Chofer_Usuario_idUsuario", "Camion_id_camion"))
        except ValueError as error:
            return jsonify({"mensaje": str(error)}), 400
        if "recorrido" in cuerpo and not Viaje.numero_no_negativo(cuerpo["recorrido"]):
            return jsonify({"mensaje": "El recorrido debe ser un número finito mayor o igual a cero."}), 400
        datos = InputSanitizer.sanitizar_campos(
            cuerpo,
            campos_texto=["origen", "destino", "observaciones"],
            campos_decimales=["recorrido", "origen_lat", "origen_lon", "destino_lat", "destino_lon"],
        )

        datos.update(ids_asignacion)

        origen = datos.get("origen")
        destino = datos.get("destino")
        fecha_salida = datos.get("fecha_salida")
        fecha_llegada = datos.get("fecha_llegada")
        id_chofer = datos.get("Chofer_Usuario_idUsuario")
        id_camion = datos.get("Camion_id_camion")

        if (
            not origen
            or not destino
            or not fecha_salida
            or not id_chofer
            or not id_camion
        ):
            return jsonify({"mensaje": "Faltan campos obligatorios"}), 400

        if len(origen) > 255 or len(destino) > 255:
            return jsonify({"mensaje": "La dirección supera los 255 caracteres"}), 400
        if not OperadorController._ubicaciones_validas(datos):
            return jsonify({"mensaje": "Coordenadas de origen o destino inválidas"}), 400

        datos["estado"] = Viaje.ESTADO_PENDIENTE
        valido, error = Viaje.validar_datos_viaje(datos)
        if not valido:
            return jsonify({"mensaje": error}), 400

        valido, error = Viaje.validar_fechas_creacion(datos)
        if not valido:
            return jsonify({"mensaje": error}), 400

        chofer_model = ChoferModel.query.get(id_chofer)
        if not chofer_model:
            return jsonify({"mensaje": "El chofer no existe"}), 400

        if not licencia_vigente(chofer_model, Viaje.convertir_fecha(fecha_salida)):
            return jsonify({"mensaje": MENSAJE_LICENCIA_FECHA}), 409

        usuario_chofer = UsuarioModel.query.get(id_chofer)
        if not usuario_chofer or usuario_chofer.estado != Usuario.ESTADO_ACTIVO:
            return jsonify({"mensaje": "El chofer no está disponible"}), 400

        viaje_chofer_activo = ViajeModel.query.filter(
            ViajeModel.Chofer_Usuario_idUsuario == id_chofer,
            ViajeModel.estado.in_(ESTADOS_VIAJE_OCUPADO),
        ).first()
        if viaje_chofer_activo:
            return jsonify({"mensaje": "El chofer ya tiene un viaje activo"}), 400

        camion_model = CamionModel.query.get(id_camion)
        if not camion_model:
            return jsonify({"mensaje": "El camión no existe"}), 400
        if camion_model.estado != Camion.ESTADO_DISPONIBLE:
            return jsonify({"mensaje": "El camión no está disponible"}), 400
        viaje_camion_activo = ViajeModel.query.filter(
            ViajeModel.Camion_id_camion == id_camion,
            ViajeModel.estado.in_(ESTADOS_VIAJE_OCUPADO),
        ).first()
        if viaje_camion_activo:
            return jsonify({"mensaje": "El camión ya tiene un viaje activo"}), 400

        # crea el viaje de dominio
        viaje = Viaje.crear_desde_datos(datos)

        # crea el camion de dominio y le pide que se asigne al viaje
        camion = Camion.crear_desde_datos(camion_model.to_dict())

        if not operador.crear_viaje(viaje):
            return jsonify({"mensaje": "No se pudo crear el viaje"}), 400

        if not camion.asignar_viaje(viaje):
            return jsonify({"mensaje": "El camión no está disponible para un viaje"}), 400

        viaje.asignar_chofer(chofer_model)

        try:
            nuevo_viaje = ViajeModel(
                OperadorLogistico_Usuario_idUsuario=operador.id_usuario,
                Chofer_Usuario_idUsuario=id_chofer,
                Camion_id_camion=id_camion,
                fecha_salida=Viaje.convertir_fecha(fecha_salida),
                fecha_llegada=Viaje.convertir_fecha(fecha_llegada),
                origen=origen,
                destino=destino,
                origen_lat=datos.get("origen_lat"),
                origen_lon=datos.get("origen_lon"),
                destino_lat=datos.get("destino_lat"),
                destino_lon=datos.get("destino_lon"),
                estado=viaje.estado,
                observaciones=datos.get("observaciones"),
                recorrido=datos.get("recorrido", 0),
            )

            camion_model.estado = camion.estado

            db.session.add(nuevo_viaje)
            db.session.flush()
            registrar(nuevo_viaje, operador.id_usuario, "viaje_creado")
            NotificacionService.crear(
                id_chofer,
                "Nuevo viaje asignado",
                (
                    f"Se te asignó el viaje #{nuevo_viaje.id_viaje}: "
                    f"{unescape(origen)} → {unescape(destino)}, con salida el {fecha_salida}."
                ),
                "viaje_asignado",
            )
            db.session.commit()
            NotificacionService.enviar_push_pendientes()
            return jsonify({"mensaje": "Viaje creado correctamente", "viaje": nuevo_viaje.to_dict()}), 201

        except Exception:
            db.session.rollback()
            logger.exception(f"Error al crear viaje por operador {operador.id_usuario}")
            return jsonify({"mensaje": "Error interno del servidor"}), 500
        
    @staticmethod
    @operador_required
    def cancelar_viaje(id_viaje):
        operador = g.operador_actual

        cuerpo = request.get_json(silent=True)
        if not isinstance(cuerpo, dict) or not isinstance(cuerpo.get("motivo"), str):
            return jsonify({"mensaje": "Ingresá un motivo de cancelación válido."}), 400
        datos = InputSanitizer.sanitizar_campos(
            cuerpo,
            campos_texto=["motivo"],
        )
        motivo = datos.get("motivo")
        valido, mensaje = Viaje.validar_motivo_cancelacion(motivo)
        if not valido:
            return jsonify({"mensaje": mensaje}), 400
        if not motivo:
            return jsonify({"mensaje": "El motivo es obligatorio"}), 400

        viaje_model = ViajeModel.query.filter_by(id_viaje=id_viaje).populate_existing().with_for_update().first()
        if viaje_model is None:
            return jsonify({"mensaje": "Viaje no encontrado"}), 404

        viaje = Viaje.crear_desde_datos(viaje_model.to_dict())
        antes = snapshot(viaje_model)

        if not operador.cancelar_viaje(viaje, motivo):
            return (
                jsonify(
                    {"mensaje": "Solo se pueden cancelar viajes pendientes o aceptados."}
                ),
                400,
            )

        try:
            viaje_model.estado = viaje.estado
            viaje_model.observaciones = viaje.observaciones
            registrar(viaje_model, operador.id_usuario, "viaje_cancelado", antes, {"motivo": motivo})
            actualizar_camion_tras_cancelacion(viaje_model)
            notificar_cancelacion_chofer(viaje_model, motivo)
            AdminNotificacionService.viaje_cancelado(viaje_model, motivo)
            db.session.commit()
            NotificacionService.enviar_push_pendientes()
            return jsonify({"mensaje": "Viaje cancelado correctamente"}), 200

        except Exception:
            db.session.rollback()
            logger.exception(f"Error al cancelar viaje {id_viaje}")
            return jsonify({"mensaje": "Error interno del servidor"}), 500

    @staticmethod
    @operador_required
    def editar_viaje(id_viaje):
        operador = g.operador_actual
        cuerpo = request.get_json(silent=True) or {}
        if not isinstance(cuerpo, dict) or isinstance(cuerpo.get("recorrido"), bool):
            return jsonify({"mensaje": "Los datos de edición o el recorrido no son válidos"}), 400

        try:
            ids_asignacion = convertir_ids_asignacion(cuerpo, ("Chofer_Usuario_idUsuario", "Camion_id_camion"))
        except ValueError as error:
            return jsonify({"mensaje": str(error)}), 400

        datos = InputSanitizer.sanitizar_campos(
            cuerpo,
            campos_texto=["origen", "destino", "observaciones"],
            campos_decimales=["recorrido", "origen_lat", "origen_lon", "destino_lat", "destino_lon"],
        )
        datos.update(ids_asignacion)

        if not OperadorController._ubicaciones_validas(datos):
            return jsonify({"mensaje": "Coordenadas de origen o destino inválidas"}), 400
        if any(len(datos.get(campo) or "") > 255 for campo in ("origen", "destino")):
            return jsonify({"mensaje": "La dirección supera los 255 caracteres"}), 400

        viaje_model = ViajeModel.query.filter_by(id_viaje=id_viaje).populate_existing().with_for_update().first()
        if viaje_model is None:
            return jsonify({"mensaje": "Viaje no encontrado"}), 404

        id_chofer = datos.get("Chofer_Usuario_idUsuario")
        id_camion = datos.get("Camion_id_camion")
        id_chofer_anterior = viaje_model.Chofer_Usuario_idUsuario
        id_camion_anterior = viaje_model.Camion_id_camion
        antes = snapshot(viaje_model)

        if id_chofer and not ChoferModel.query.get(id_chofer):
            return jsonify({"mensaje": "El chofer no existe"}), 400

        if id_chofer and id_chofer != id_chofer_anterior:
            if not licencia_vigente(db.session.get(ChoferModel, id_chofer)):
                return jsonify({"mensaje": MENSAJE_LICENCIA}), 409
            usuario_chofer = db.session.get(UsuarioModel, id_chofer)
            if not usuario_chofer or usuario_chofer.estado != Usuario.ESTADO_ACTIVO:
                return jsonify({"mensaje": "El chofer no está activo"}), 409
            ocupado = ViajeModel.query.filter(ViajeModel.Chofer_Usuario_idUsuario == id_chofer,
                ViajeModel.id_viaje != id_viaje, ViajeModel.estado.in_(ESTADOS_VIAJE_OCUPADO)).first()
            if ocupado:
                return jsonify({"mensaje": "El chofer ya tiene otro viaje activo"}), 409

        if id_camion and not CamionModel.query.get(id_camion):
            return jsonify({"mensaje": "El camión no existe"}), 400

        if id_camion and id_camion != viaje_model.Camion_id_camion:
            if viaje_model.estado not in {"pendiente", "aceptado"}:
                return jsonify({"mensaje": "No se puede cambiar el camión de un viaje iniciado"}), 409
            camion_destino = CamionModel.query.filter_by(id_camion=id_camion).populate_existing().with_for_update().first()
            if camion_destino.estado != Camion.ESTADO_DISPONIBLE:
                return jsonify({"mensaje": "El camión no está disponible"}), 409
            ocupado = ViajeModel.query.filter(ViajeModel.Camion_id_camion == id_camion,
                ViajeModel.id_viaje != id_viaje, ViajeModel.estado.in_(ESTADOS_VIAJE_OCUPADO)).first()
            if ocupado:
                return jsonify({"mensaje": "El camión ya tiene otro viaje activo"}), 409
            try:
                comprobar_capacidad(id_viaje, camion_destino)
            except ErrorCarga as error:
                return jsonify({"mensaje": str(error)}), error.codigo

        viaje_dict = viaje_model.to_dict()
        # La edición conserva el texto almacenado cuando el campo se omite.
        viaje_dict["observaciones"] = viaje_model.observaciones
        viaje_dict["origen"] = viaje_model.origen
        viaje_dict["destino"] = viaje_model.destino
        viaje_dict["id_operador"] = viaje_dict.get("OperadorLogistico_Usuario_idUsuario")
        viaje_dict["id_chofer"] = viaje_dict.get("Chofer_Usuario_idUsuario")
        viaje_dict["id_camion"] = viaje_dict.get("Camion_id_camion")

        viaje = Viaje.crear_desde_datos(viaje_dict)
        editado, mensaje_error = operador.editar_viaje(viaje, datos)

        if not editado:
            return jsonify({"mensaje": mensaje_error}), 400

        cambia_asignacion = viaje.id_chofer != id_chofer_anterior
        cambia_salida = Viaje.convertir_fecha(viaje.fecha_salida) != viaje_model.fecha_salida
        if (cambia_asignacion or cambia_salida) and not licencia_vigente(
            db.session.get(ChoferModel, viaje.id_chofer), Viaje.convertir_fecha(viaje.fecha_salida)
        ):
            return jsonify({"mensaje": MENSAJE_LICENCIA_FECHA}), 409

        for prefijo in ("origen", "destino"):
            if prefijo in datos and datos.get(prefijo) != getattr(viaje_model, prefijo):
                setattr(viaje_model, f"{prefijo}_lat", datos.get(f"{prefijo}_lat"))
                setattr(viaje_model, f"{prefijo}_lon", datos.get(f"{prefijo}_lon"))

        viaje_model.estado = viaje.estado
        viaje_model.origen = viaje.origen
        viaje_model.destino = viaje.destino
        viaje_model.fecha_salida = Viaje.convertir_fecha(viaje.fecha_salida)
        viaje_model.fecha_llegada = Viaje.convertir_fecha(viaje.fecha_llegada)
        viaje_model.recorrido = viaje.recorrido
        viaje_model.observaciones = viaje.observaciones
        viaje_model.Chofer_Usuario_idUsuario = viaje.id_chofer
        viaje_model.Camion_id_camion = viaje.id_camion

        try:
            registrar(viaje_model, operador.id_usuario, "viaje_editado", antes)
            if viaje.id_camion != id_camion_anterior:
                camion_destino.estado = Camion.ESTADO_EN_VIAJE
                actualizar_camion_tras_cancelacion(SimpleNamespace(
                    Camion_id_camion=id_camion_anterior, id_viaje=id_viaje))
            if viaje.id_chofer != id_chofer_anterior:
                NotificacionService.crear(
                    viaje.id_chofer,
                    "Viaje asignado",
                    (
                        f"Se te reasignó el viaje #{viaje_model.id_viaje}: "
                        f"{unescape(viaje.origen)} → {unescape(viaje.destino)}."
                    ),
                    "viaje_asignado",
                )
                NotificacionService.crear(
                    id_chofer_anterior,
                    "Asignación de viaje actualizada",
                    f"El viaje #{viaje_model.id_viaje} fue reasignado a otro chofer.",
                    "viaje_reasignado",
                )
            else:
                etiquetas = {"origen": "origen", "destino": "destino",
                    "fecha_salida": "fecha de salida", "Camion_id_camion": "camión"}
                despues = snapshot(viaje_model)
                modificados = [etiqueta for campo, etiqueta in etiquetas.items()
                    if antes[campo] != despues[campo]]
                if modificados:
                    indicacion = (" Revisá los datos y aceptá el viaje antes de escanear la salida."
                        if viaje_model.estado == Viaje.ESTADO_PENDIENTE else " Revisá los datos actualizados del viaje.")
                    NotificacionService.crear(viaje.id_chofer, "Viaje actualizado",
                        f"Se actualizó el viaje #{viaje_model.id_viaje}: {', '.join(modificados)}.{indicacion}",
                        "viaje_actualizado")
            db.session.commit()
            NotificacionService.enviar_push_pendientes()
            return jsonify({"mensaje": "Viaje actualizado correctamente", "viaje": viaje_model.to_dict()}), 200
        except Exception:
            db.session.rollback()
            logger.exception(f"Error al editar viaje {id_viaje}")
            return jsonify({"mensaje": "Error interno del servidor"}), 500
        
    @staticmethod
    @operador_required
    def listar_camiones():
        try:
            consulta = CamionModel.query
            if request.args.get("disponibles") == "1":
                consulta = consulta.filter(
                    CamionModel.estado == Camion.ESTADO_DISPONIBLE,
                    ~CamionModel.id_camion.in_(
                        db.session.query(ViajeModel.Camion_id_camion).filter(
                            ViajeModel.estado.in_(ESTADOS_VIAJE_OCUPADO)
                        )
                    ),
                )
            camiones = consulta.all()
            return jsonify([c.to_dict() for c in camiones]), 200
        except Exception:
            logger.exception("Error al listar camiones")
            return jsonify({"mensaje": "Error interno del servidor"}), 500

    @staticmethod
    @operador_required
    def listar_choferes():
        try:
            solo_disponibles = request.args.get("disponibles") == "1"
            choferes = (
                db.session.query(ChoferModel, UsuarioModel)
                .join(
                    UsuarioModel,
                    ChoferModel.Usuario_idUsuario == UsuarioModel.id_usuario,
                )
            )
            if solo_disponibles:
                choferes = choferes.filter(
                    UsuarioModel.estado == Usuario.ESTADO_ACTIVO,
                    ChoferModel.vencimientoLicencia >= hoy_operativo(),
                    ChoferModel.licencia.isnot(None),
                    db.func.trim(ChoferModel.licencia) != "",
                    ~ChoferModel.Usuario_idUsuario.in_(
                        db.session.query(ViajeModel.Chofer_Usuario_idUsuario)
                        .filter(ViajeModel.estado.in_(ESTADOS_VIAJE_OCUPADO))
                    ),
                )
            choferes = choferes.all()

            resultado = []
            for chofer, usuario in choferes:
                resultado.append(
                    {
                        "id_usuario": usuario.id_usuario,
                        "nombre": texto_personal(usuario.nombre),
                        "apellido": texto_personal(usuario.apellido),
                        "estado": usuario.estado,
                        "licencia": chofer.licencia,
                        "vencimientoLicencia": str(chofer.vencimientoLicencia),
                        "legajo": chofer.legajo,
                    }
                )

            return jsonify(resultado), 200
        except Exception:
            logger.exception("Error al listar choferes")
            return jsonify({"mensaje": "Error interno del servidor"}), 500

    @staticmethod
    @operador_required
    def obtener_estadisticas():
        operador = g.operador_actual

        mes = request.args.get("mes", hoy_operativo().strftime("%Y-%m"))
        try:
            if len(mes) != 7:
                raise ValueError
            inicio = datetime.strptime(mes, "%Y-%m").date()
            if inicio.strftime("%Y-%m") != mes or (inicio.year == 9999 and inicio.month == 12):
                raise ValueError
            fin = date(inicio.year + 1, 1, 1) if inicio.month == 12 else date(inicio.year, inicio.month + 1, 1)
        except ValueError:
            return jsonify({"mensaje": "El mes debe tener el formato AAAA-MM"}), 400

        try:
            viajes_operador = ViajeModel.query
            if request.args.get("alcance") != "todos":
                viajes_operador = viajes_operador.filter_by(OperadorLogistico_Usuario_idUsuario=operador.id_usuario)
            viajes = viajes_operador.filter(
                ViajeModel.fecha_salida >= inicio,
                ViajeModel.fecha_salida < fin,
            ).order_by(ViajeModel.fecha_salida.desc(), ViajeModel.id_viaje.desc()).all()

            total_viajes = len(viajes)
            viajes_pendientes = sum(1 for v in viajes if v.estado == Viaje.ESTADO_PENDIENTE)
            viajes_aceptados = sum(1 for v in viajes if v.estado == Viaje.ESTADO_ACEPTADO)
            viajes_en_curso = sum(1 for v in viajes if v.estado == Viaje.ESTADO_EN_CURSO)
            viajes_finalizados = sum(1 for v in viajes if v.estado == Viaje.ESTADO_FINALIZADO)
            viajes_cancelados = sum(1 for v in viajes if v.estado == Viaje.ESTADO_CANCELADO)

            id_camiones = [fila[0] for fila in viajes_operador.with_entities(
                ViajeModel.Camion_id_camion
            ).distinct().all()]
            reportes = (
                ReporteModel.query.filter(
                    ReporteModel.Camion_id_camion.in_(id_camiones),
                    ReporteModel.fecha_hora >= inicio,
                    ReporteModel.fecha_hora < fin,
                ).order_by(ReporteModel.fecha_hora.desc(), ReporteModel.id_reporte.desc()).all()
                if id_camiones
                else []
            )

            reportes_pendientes = sum(1 for r in reportes if r.estado == "pendiente")
            reportes_en_revision = sum(1 for r in reportes if r.estado == "en revision")
            reportes_resueltos = sum(1 for r in reportes if r.estado == "resuelto")

            from collections import Counter

            conteo_choferes = Counter(v.Chofer_Usuario_idUsuario for v in viajes)
            choferes_top = []
            for id_chofer, total in conteo_choferes.most_common(5):
                usuario = UsuarioModel.query.get(id_chofer)
                if usuario:
                    choferes_top.append({
                        "id_usuario": id_chofer,
                        "nombre": texto_personal(usuario.nombre),
                        "apellido": texto_personal(usuario.apellido),
                        "total_viajes": total,
                    })

            conteo_camiones = Counter(v.Camion_id_camion for v in viajes)
            camiones_top = []
            for id_camion, total in conteo_camiones.most_common(5):
                camion = CamionModel.query.get(id_camion)
                if camion:
                    camiones_top.append({
                        "id_camion": id_camion,
                        "matricula": camion.matricula,
                        "marca": camion.marca,
                        "modelo": camion.modelo,
                        "total_viajes": total,
                    })

            return jsonify({
                "mes": mes,
                "alcance": "todos" if request.args.get("alcance") == "todos" else "mios",
                "resumen": {
                    "total_viajes": total_viajes,
                    "viajes_pendientes": viajes_pendientes,
                    "viajes_aceptados": viajes_aceptados,
                    "viajes_en_curso": viajes_en_curso,
                    "viajes_finalizados": viajes_finalizados,
                    "viajes_cancelados": viajes_cancelados,
                    "reportes_pendientes": reportes_pendientes,
                    "reportes_en_revision": reportes_en_revision,
                    "reportes_resueltos": reportes_resueltos,
                },
                "ultimos_viajes": [v.to_dict() for v in viajes],
                "ultimos_reportes": [r.to_dict() for r in reportes],
                "choferes_mas_usados": choferes_top,
                "camiones_mas_usados": camiones_top,
            }), 200

        except Exception:
            logger.exception(f"Error al obtener estadisticas del operador {operador.id_usuario}")
            return jsonify({"mensaje": "Error interno del servidor"}), 500

    @staticmethod
    @operador_required
    def listar_mecanicos():
        try:
            mecanicos = db.session.query(MecanicoModel, UsuarioModel).join(
                UsuarioModel, MecanicoModel.Usuario_idUsuario == UsuarioModel.id_usuario
            ).all()

            resultado = []
            for mecanico, usuario in mecanicos:
                resultado.append({
                    "id_usuario": usuario.id_usuario,
                    "nombre": texto_personal(usuario.nombre),
                    "apellido": texto_personal(usuario.apellido),
                    "estado": usuario.estado,
                    "legajo": mecanico.legajo,
                    "especialidad": mecanico.especialidad,
                })

            return jsonify(resultado), 200
        except Exception:
            logger.exception("Error al listar mecanicos")
            return jsonify({"mensaje": "Error interno del servidor"}), 500
