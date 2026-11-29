import re
from datetime import datetime

from utils.texto_personal import texto_personal
from services.admin_notificacion_service import AdminNotificacionService
from services.avisos_licencias_service import generar_aviso_licencia
from services.notificacion_service import mensaje_reporte_asignado
from flask import g, jsonify, request
from services.notificaciones_consulta import consulta_usuario, listar_pagina, ordenar, resumen_usuario, sin_leer

from db_instance import db
from models.camion_model import CamionModel
from models.notificacion_model import NotificacionModel
from models.usuario_model import UsuarioModel

from src.Notificacion import Notificacion
from src.Usuario import Usuario
from utils.auth_decorators import usuario_required
from utils.app_logger import get_app_logger


logger = get_app_logger()

MENSAJE_ASIGNACION_ANTERIOR = re.compile(
    r"Se te asign[oó] el reporte #([0-9]+) del cami[oó]n #([0-9]{1,10})\."
)


class NotificacionController:

    @staticmethod
    def crear_objeto_usuario(usuario_model):
        if usuario_model is None:
            return None

        datos_usuario = usuario_model.to_dict()
        datos_usuario["password"] = usuario_model.password

        return Usuario.crear_desde_datos(datos_usuario)

    @staticmethod
    def crear_objeto_notificacion(notificacion_model, usuario=None):
        if notificacion_model is None:
            return None

        return Notificacion.crear_desde_datos(
            {
                "id_notificacion": notificacion_model.id_notificacion,
                "id_usuario": notificacion_model.Usuario_idUsuario,
                "titulo": notificacion_model.titulo,
                "mensaje": notificacion_model.mensaje,
                "leida": notificacion_model.leida,
                "fecha_hora": notificacion_model.fecha_hora,
                "tipo": notificacion_model.tipo,
            },
            usuario=usuario,
        )

    @staticmethod
    def actualizar_modelo_notificacion(
        notificacion_model,
        notificacion_clase
    ):
        # copia cambios del dominio al modelo
        notificacion_model.leida = notificacion_clase.leida

    @staticmethod
    def convertir_notificacion(notificacion_model):
        # arma la respuesta de una notificacion
        usuario_model = UsuarioModel.query.get(
            notificacion_model.Usuario_idUsuario
        )

        usuario = NotificacionController.crear_objeto_usuario(usuario_model)

        notificacion = (
            NotificacionController.crear_objeto_notificacion(
                notificacion_model,
                usuario
            )
        )

        datos = notificacion.to_dict()
        datos["Usuario_idUsuario"] = datos.pop("id_usuario")
        datos["usuario_destino"] = None
        datos["fecha_iso"] = notificacion_model.fecha_hora.isoformat(timespec="seconds") if notificacion_model.fecha_hora else None
        datos["accion_url"] = AdminNotificacionService.enlace(notificacion_model.tipo) if usuario_model and usuario_model.rol == "admin" else None

        if usuario_model is not None:
            datos["usuario_destino"] = {
                "id_usuario": usuario_model.id_usuario,
                "username": usuario_model.username,
                "nombre": texto_personal(usuario_model.nombre),
                "apellido": texto_personal(usuario_model.apellido),
                "rol": usuario_model.rol,
            }

        return datos

    @staticmethod
    def convertir_notificaciones(notificaciones):
        datos = [
            NotificacionController.convertir_notificacion(notificacion)
            for notificacion in notificaciones
        ]
        asignaciones_anteriores = []
        for aviso in datos:
            if aviso["tipo"] != "reporte_asignado":
                continue
            coincidencia = MENSAJE_ASIGNACION_ANTERIOR.fullmatch(aviso["mensaje"])
            if coincidencia:
                id_reporte, id_camion = coincidencia.groups()
                asignaciones_anteriores.append((aviso, id_reporte, int(id_camion)))

        if asignaciones_anteriores:
            ids_camiones = {id_camion for _, _, id_camion in asignaciones_anteriores}
            camiones = {
                camion.id_camion: camion
                for camion in CamionModel.query.filter(
                    CamionModel.id_camion.in_(ids_camiones)
                ).all()
            }
            for aviso, id_reporte, id_camion in asignaciones_anteriores:
                aviso["mensaje"] = mensaje_reporte_asignado(id_reporte, camiones.get(id_camion))

        return datos

    @staticmethod
    @usuario_required
    def listar_mis_notificaciones():
        # lista notificaciones del usuario logueado
        usuario_actual = g.usuario_actual
        id_usuario = usuario_actual.id_usuario
        if usuario_actual.rol == Usuario.ROL_CHOFER:
            try:
                generar_aviso_licencia(id_usuario)
            except Exception:
                # El fallo del recordatorio no debe impedir leer otros avisos.
                logger.exception("No se pudo revisar el vencimiento de licencia")
        if "pagina" in request.args or "por_pagina" in request.args:
            try:
                notificaciones, paginacion = listar_pagina(id_usuario, request.args)
            except ValueError as error:
                return jsonify({"mensaje": str(error)}), 400
            return jsonify({
                "notificaciones": NotificacionController.convertir_notificaciones(notificaciones),
                "paginacion": paginacion,
            }), 200

        # Conserva la respuesta completa de los clientes que todavía no solicitan páginas.
        notificaciones = ordenar(consulta_usuario(id_usuario)).all()

        return jsonify({
            "notificaciones": NotificacionController.convertir_notificaciones(notificaciones)
        }), 200

    @staticmethod
    @usuario_required
    def obtener_resumen():
        usuario = g.usuario_actual
        if usuario.rol == Usuario.ROL_CHOFER:
            try:
                generar_aviso_licencia(usuario.id_usuario)
            except Exception:
                logger.exception("No se pudo revisar el vencimiento de licencia")
        consulta = consulta_usuario(usuario.id_usuario)
        ultima = ordenar(consulta.filter(sin_leer())).first() or ordenar(consulta).first()
        return jsonify({
            "resumen": resumen_usuario(usuario.id_usuario),
            "ultima_notificacion": NotificacionController.convertir_notificaciones([ultima])[0] if ultima else None,
        }), 200

    @staticmethod
    @usuario_required
    def marcar_todas_como_leidas():
        try:
            cantidad = consulta_usuario(g.usuario_actual.id_usuario).filter(sin_leer()).update(
                {NotificacionModel.leida: True}, synchronize_session="fetch"
            )
            db.session.commit()
        except Exception:
            db.session.rollback()
            logger.exception("No se pudieron marcar las notificaciones como leídas")
            return jsonify({"mensaje": "No se pudieron marcar las notificaciones como leídas."}), 500
        return jsonify({"mensaje": "Tus notificaciones se marcaron como leídas.", "actualizadas": cantidad}), 200

    @staticmethod
    @usuario_required
    def marcar_como_leida(id_notificacion):
        # marca una notificacion como leida
        usuario_actual = NotificacionController.crear_objeto_usuario(
            g.usuario_actual
        )

        notificacion_model = NotificacionModel.query.get(id_notificacion)

        if notificacion_model is None or notificacion_model.eliminada_en is not None:
            return jsonify({
                "mensaje": "Notificacion no encontrada"
            }), 404

        notificacion = (
            NotificacionController.crear_objeto_notificacion(
                notificacion_model
            )
        )

        if notificacion is None:
            return jsonify({
                "mensaje": "No se pudo leer la notificacion"
            }), 400

        # la regla de permiso esta en Notificacion
        if not notificacion.marcar_como_leida_por(usuario_actual):
            return jsonify({
                "mensaje": "No tenes permisos para modificar esta notificacion"
            }), 403

        NotificacionController.actualizar_modelo_notificacion(
            notificacion_model,
            notificacion
        )

        try:
            db.session.commit()
        except Exception:
            db.session.rollback()
            logger.exception("No se pudo marcar la notificacion como leida")

            return jsonify({
                "mensaje": "No se pudo marcar la notificacion como leida"
            }), 500

        return jsonify({
            "mensaje": "Notificacion marcada como leida",
            "notificacion": NotificacionController.convertir_notificaciones([notificacion_model])[0]
        }), 200

    @staticmethod
    @usuario_required
    def eliminar(id_notificacion):
        return NotificacionController.cambiar_visibilidad(id_notificacion, eliminar=True)

    @staticmethod
    @usuario_required
    def restaurar(id_notificacion):
        return NotificacionController.cambiar_visibilidad(id_notificacion, eliminar=False)

    @staticmethod
    def cambiar_visibilidad(id_notificacion, eliminar):
        aviso = NotificacionModel.query.filter_by(
            id_notificacion=id_notificacion, Usuario_idUsuario=g.usuario_actual.id_usuario
        ).first()
        if aviso is None:
            return jsonify({"mensaje": "Notificación no encontrada."}), 404
        try:
            if eliminar and aviso.eliminada_en is None:
                aviso.eliminada_en = datetime.now()
            elif not eliminar:
                aviso.eliminada_en = None
            db.session.commit()
        except Exception:
            db.session.rollback()
            logger.exception("No se pudo cambiar la visibilidad de una notificación")
            return jsonify({"mensaje": "No se pudo actualizar la notificación. Volvé a intentarlo."}), 500
        return jsonify({
            "mensaje": "Notificación eliminada." if eliminar else "Notificación restaurada.",
            "resumen": resumen_usuario(g.usuario_actual.id_usuario),
        }), 200
