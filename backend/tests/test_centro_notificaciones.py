import unittest
from datetime import datetime
from unittest.mock import patch

from flask import Flask, g
from flask_jwt_extended import JWTManager

from db_instance import db
from controllers.notificacion_controller import NotificacionController
from models.notificacion_model import NotificacionModel
from models.usuario_model import UsuarioModel
from routes.notificacion_routes import notificacion_routes


class CentroNotificacionesTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.app = Flask(__name__)
        cls.app.config.update(SQLALCHEMY_DATABASE_URI="sqlite:///:memory:", SQLALCHEMY_TRACK_MODIFICATIONS=False, JWT_SECRET_KEY="notificaciones-test-secret")
        db.init_app(cls.app)
        JWTManager(cls.app)
        cls.app.register_blueprint(notificacion_routes)
        cls.context = cls.app.app_context()
        cls.context.push()
        db.create_all()
        for id_usuario, rol in enumerate(["admin", "operador", "mecanico", "chofer"], 1):
            db.session.add(UsuarioModel(id_usuario=id_usuario, username=rol, password="test", nombre="Persona", apellido="Prueba", rol=rol, estado="activo"))
        db.session.commit()

    @classmethod
    def tearDownClass(cls):
        db.session.remove()
        db.drop_all()
        db.engine.dispose()
        cls.context.pop()

    def setUp(self):
        self.aviso = patch("controllers.notificacion_controller.generar_aviso_licencia").start()
        self.addCleanup(patch.stopall)
        NotificacionModel.query.delete()
        for usuario in range(1, 5):
            for numero in range(1, 24):
                db.session.add(NotificacionModel(id_notificacion=usuario * 100 + numero, Usuario_idUsuario=usuario, titulo=f"Viaje {numero}", mensaje="Revisar frenos" if numero % 5 == 0 else "Actualización de viaje", leida=numero % 3 == 0, fecha_hora=datetime(2026, 11, 29, 10, numero // 2), tipo="viaje_asignado"))
        db.session.commit()

    def llamar(self, metodo="listar_mis_notificaciones", query="", usuario=1, http="GET", **kwargs):
        with self.app.test_request_context(f"/api/notificaciones{query}", method=http):
            g.usuario_actual = db.session.get(UsuarioModel, usuario)
            response, status = getattr(NotificacionController, metodo).__wrapped__(**kwargs)
            return response.get_json(), status

    def test_paginacion_aisla_destinatarios_en_los_cuatro_roles(self):
        for usuario in range(1, 5):
            with self.subTest(usuario=usuario):
                datos, status = self.llamar(query="?pagina=2&por_pagina=10", usuario=usuario)
                self.assertEqual(status, 200)
                self.assertEqual(len(datos["notificaciones"]), 10)
                self.assertEqual(datos["paginacion"], {"pagina": 2, "por_pagina": 10, "total": 23, "total_paginas": 3})
                self.assertTrue(all(item["Usuario_idUsuario"] == usuario for item in datos["notificaciones"]))

    def test_paginas_no_repiten_avisos_con_fechas_iguales(self):
        primera, _ = self.llamar(query="?pagina=1&por_pagina=10")
        segunda, _ = self.llamar(query="?pagina=2&por_pagina=10")
        ids = [item["id_notificacion"] for item in primera["notificaciones"] + segunda["notificaciones"]]
        self.assertEqual(len(ids), len(set(ids)))
        self.assertEqual(ids, sorted(ids, reverse=True))
        self.assertIn("T", primera["notificaciones"][0]["fecha_iso"])

    def test_busqueda_y_lectura_se_aplican_antes_de_paginar(self):
        datos, status = self.llamar(query="?pagina=1&por_pagina=2&estado=sin_leer&buscar=frenos&orden=antiguas")
        self.assertEqual(status, 200)
        self.assertEqual(datos["paginacion"]["total"], 3)
        self.assertEqual([item["id_notificacion"] for item in datos["notificaciones"]], [105, 110])
        self.assertTrue(all(not item["leida"] for item in datos["notificaciones"]))

    def test_limites_del_mes_y_busqueda_literal(self):
        db.session.add_all([
            NotificacionModel(Usuario_idUsuario=1, titulo="100% completado", mensaje="Prueba", leida=False, fecha_hora=datetime(2026, 10, 31, 23, 59)),
            NotificacionModel(Usuario_idUsuario=1, titulo="Diciembre", mensaje="Prueba", leida=False, fecha_hora=datetime(2026, 12, 1, 3)),
        ])
        db.session.commit()
        datos, _ = self.llamar(query="?pagina=1&mes=2026-11")
        self.assertEqual(datos["paginacion"]["total"], 23)
        literal, _ = self.llamar(query="?pagina=1&buscar=%25")
        self.assertEqual(literal["paginacion"]["total"], 1)

    def test_aviso_al_cambiar_el_dia_utc_pertenece_al_mes_argentino(self):
        db.session.add(NotificacionModel(Usuario_idUsuario=1, titulo="Último aviso de noviembre",
            mensaje="Prueba", leida=False, fecha_hora=datetime(2026, 12, 1, 2, 59)))
        db.session.commit()
        datos, status = self.llamar(query="?pagina=1&mes=2026-11&buscar=Último aviso")
        self.assertEqual(status, 200)
        self.assertEqual(datos["paginacion"]["total"], 1)
        self.assertEqual(datos["notificaciones"][0]["fecha_iso"], "2026-12-01T02:59:00Z")
        diciembre, _ = self.llamar(query="?pagina=1&mes=2026-12&buscar=Último aviso")
        self.assertEqual(diciembre["paginacion"]["total"], 0)

    def test_parametros_invalidos_se_rechazan(self):
        for query in ["pagina=0", "pagina=abc", "por_pagina=999", "estado=otro", "orden=otro", "mes=2026-13", "mes=2026-1", "mes=9999-12"]:
            with self.subTest(query=query):
                datos, status = self.llamar(query=f"?pagina=1&{query}")
                if query.startswith("pagina="):
                    datos, status = self.llamar(query=f"?{query}")
                self.assertEqual(status, 400)
                self.assertIn("mensaje", datos)

    def test_el_resumen_cuenta_el_historial_completo_de_cada_rol(self):
        for usuario in range(1, 5):
            datos, status = self.llamar("obtener_resumen", usuario=usuario)
            self.assertEqual(status, 200)
            self.assertEqual(datos["resumen"], {"total": 23, "sin_leer": 16, "leidas": 7})
            self.assertEqual(datos["ultima_notificacion"]["Usuario_idUsuario"], usuario)
            self.assertFalse(datos["ultima_notificacion"]["leida"])

    def test_marcar_todas_solo_afecta_al_usuario_actual_y_es_idempotente(self):
        for usuario in range(1, 5):
            antes = NotificacionModel.query.filter(NotificacionModel.Usuario_idUsuario != usuario, NotificacionModel.leida.is_(False)).count()
            datos, status = self.llamar("marcar_todas_como_leidas", usuario=usuario, http="PUT")
            self.assertEqual((status, datos["actualizadas"]), (200, 16))
            self.assertEqual(NotificacionModel.query.filter(NotificacionModel.Usuario_idUsuario != usuario, NotificacionModel.leida.is_(False)).count(), antes)
            repetido, _ = self.llamar("marcar_todas_como_leidas", usuario=usuario, http="PUT")
            self.assertEqual(repetido["actualizadas"], 0)
            self.assertEqual(NotificacionModel.query.filter_by(Usuario_idUsuario=usuario).count(), 23)

    def test_paginas_fuera_de_rango_y_resultados_vacios(self):
        datos, _ = self.llamar(query="?pagina=99&por_pagina=10")
        self.assertEqual(datos["paginacion"]["pagina"], 3)
        vacio, _ = self.llamar(query="?pagina=99&buscar=inexistente")
        self.assertEqual(vacio["paginacion"]["pagina"], 1)
        self.assertEqual(vacio["notificaciones"], [])

    def test_clientes_anteriores_conservan_el_historial_completo(self):
        datos, _ = self.llamar()
        self.assertEqual(len(datos["notificaciones"]), 23)
        self.assertNotIn("paginacion", datos)

    def test_las_rutas_nuevas_requieren_autenticacion(self):
        with self.app.test_client() as client:
            self.assertEqual(client.get("/api/notificaciones/resumen").status_code, 401)
            self.assertEqual(client.put("/api/notificaciones/leidas").status_code, 401)
            self.assertEqual(client.delete("/api/notificaciones/101").status_code, 401)
            self.assertEqual(client.put("/api/notificaciones/101/restaurar").status_code, 401)

    def test_eliminar_y_deshacer_en_los_cuatro_roles(self):
        for usuario in range(1, 5):
            with self.subTest(usuario=usuario):
                id_aviso = usuario * 100 + 1
                datos, status = self.llamar("eliminar", usuario=usuario, http="DELETE", id_notificacion=id_aviso)
                self.assertEqual(status, 200)
                self.assertEqual(datos["resumen"], {"total": 22, "sin_leer": 15, "leidas": 7})
                registro = db.session.get(NotificacionModel, id_aviso)
                self.assertIsNotNone(registro.eliminada_en)
                fecha_eliminacion = registro.eliminada_en
                self.llamar("eliminar", usuario=usuario, http="DELETE", id_notificacion=id_aviso)
                self.assertEqual(registro.eliminada_en, fecha_eliminacion)
                lista, _ = self.llamar(usuario=usuario)
                self.assertNotIn(id_aviso, [item["id_notificacion"] for item in lista["notificaciones"]])
                pagina, _ = self.llamar(query="?pagina=1", usuario=usuario)
                self.assertEqual(pagina["paginacion"]["total"], 22)
                restaurado, status = self.llamar("restaurar", usuario=usuario, http="PUT", id_notificacion=id_aviso)
                self.assertEqual(status, 200)
                self.assertEqual(restaurado["resumen"], {"total": 23, "sin_leer": 16, "leidas": 7})
                self.assertIsNone(registro.eliminada_en)
                self.assertEqual(registro.tipo, "viaje_asignado")

    def test_no_se_pueden_eliminar_ni_restaurar_avisos_de_otras_personas(self):
        for usuario in range(1, 5):
            for metodo, http in [("eliminar", "DELETE"), ("restaurar", "PUT")]:
                _, status = self.llamar(metodo, usuario=usuario, http=http, id_notificacion=(usuario % 4 + 1) * 100 + 1)
                self.assertEqual(status, 404)
        self.assertEqual(NotificacionModel.query.filter(NotificacionModel.eliminada_en.is_not(None)).count(), 0)
        _, status = self.llamar("eliminar", http="DELETE", id_notificacion=99999)
        self.assertEqual(status, 404)

    def test_marcar_todas_ignora_los_avisos_eliminados(self):
        self.llamar("eliminar", http="DELETE", id_notificacion=101)
        datos, status = self.llamar("marcar_todas_como_leidas", http="PUT")
        self.assertEqual((status, datos["actualizadas"]), (200, 15))
        self.assertFalse(db.session.get(NotificacionModel, 101).leida)
        restaurado, _ = self.llamar("restaurar", http="PUT", id_notificacion=101)
        self.assertEqual(restaurado["resumen"]["sin_leer"], 1)

    def test_fallo_al_eliminar_no_oculta_el_aviso(self):
        with patch.object(db.session, "commit", side_effect=RuntimeError("fallo simulado")):
            _, status = self.llamar("eliminar", http="DELETE", id_notificacion=101)
        self.assertEqual(status, 500)
        self.assertIsNone(db.session.get(NotificacionModel, 101).eliminada_en)


if __name__ == "__main__":
    unittest.main()
