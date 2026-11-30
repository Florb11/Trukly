import unittest
from datetime import datetime, timedelta, date
from types import SimpleNamespace
from flask import g
from controllers.chofer_controller import ChoferController
from db_instance import db
from models.reporte_model import ReporteModel
from models.usuario_model import UsuarioModel
from models.chofer_model import ChoferModel


class ReportesChoferPaginacionTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        from test_admin_estadisticas_mensuales import AdminEstadisticasMensualesTest
        cls.fixture = AdminEstadisticasMensualesTest
        cls.fixture.setUpClass()
        db.session.add(UsuarioModel(id_usuario=4, username='otro_chofer', password='x', nombre='Otro', apellido='Chofer', rol='chofer'))
        db.session.add(ChoferModel(Usuario_idUsuario=4, licencia='L4', vencimientoLicencia=date(2099, 1, 1), legajo='C4'))
        for i in range(45):
            descripcion = 'Falla única 5' if i == 5 else 'Fuga 100%_literal' if i == 44 else f'Reporte {i}'
            db.session.add(ReporteModel(id_reporte=100+i, fecha_hora=datetime(2026, 11, 1, 23, 59, 59)+timedelta(days=i), descripcion=descripcion, estado='pendiente' if i % 2 == 0 else 'resuelto', Camion_id_camion=1, Chofer_Usuario_idUsuario=1))
        db.session.add(ReporteModel(id_reporte=999, fecha_hora=datetime(2027, 1, 1), descripcion='Falla única 5', estado='pendiente', Camion_id_camion=1, Chofer_Usuario_idUsuario=4))
        db.session.commit()

    @classmethod
    def tearDownClass(cls):
        cls.fixture.tearDownClass()

    def consultar(self, parametros='?pagina=1'):
        chofer = SimpleNamespace(id_usuario=1, obtener_mis_reportes=lambda query: query.filter_by(Chofer_Usuario_idUsuario=1).all())
        with self.fixture.app.test_request_context('/api/choferes/mis-reportes'+parametros):
            g.chofer_actual = chofer
            respuesta, codigo = ChoferController.listar_reportes_propios.__wrapped__()
            return respuesta.get_json(), codigo

    def test_paginas_de_20_ordenadas_sin_duplicados_y_solo_propias(self):
        paginas = [self.consultar(f'?pagina={p}')[0] for p in (1, 2, 3)]
        self.assertEqual([len(p['reportes']) for p in paginas], [20, 20, 7])
        ids = [r['id_reporte'] for p in paginas for r in p['reportes']]
        self.assertEqual(ids, list(range(144, 99, -1))+[2, 1])
        self.assertEqual(len(ids), len(set(ids)))
        self.assertNotIn(999, ids)
        self.assertEqual(paginas[0]['paginacion'], {'pagina': 1, 'por_pagina': 20, 'total': 47, 'total_paginas': 3})

    def test_busca_en_todo_el_historial_y_no_solo_primera_pagina(self):
        datos, codigo = self.consultar('?pagina=1&buscar=Falla%20%C3%BAnica%205')
        self.assertEqual(codigo, 200)
        self.assertEqual([r['id_reporte'] for r in datos['reportes']], [105])
        self.assertEqual(datos['paginacion']['total'], 1)

    def test_busca_matricula_y_filtra_estado_antes_de_paginar(self):
        datos, codigo = self.consultar('?pagina=1&buscar=AAA111&estado=pendiente')
        self.assertEqual(codigo, 200)
        self.assertEqual(datos['paginacion']['total'], 24)
        self.assertEqual(len(datos['reportes']), 20)
        self.assertTrue(all(r['estado'] == 'pendiente' for r in datos['reportes']))

    def test_intervalo_incluye_hasta_el_final_del_ultimo_dia(self):
        datos, codigo = self.consultar('?pagina=1&desde=2026-11-10&hasta=2026-11-12')
        self.assertEqual(codigo, 200)
        self.assertEqual([r['id_reporte'] for r in datos['reportes']], [111, 110, 109])

    def test_sin_coincidencias_y_pagina_fuera_de_rango(self):
        datos, _ = self.consultar('?pagina=999&buscar=inexistente')
        self.assertEqual(datos['reportes'], [])
        self.assertEqual(datos['paginacion']['pagina'], 1)
        self.assertEqual(datos['paginacion']['total_paginas'], 1)
        datos, _ = self.consultar('?pagina=999')
        self.assertEqual(datos['paginacion']['pagina'], 3)
        self.assertEqual(len(datos['reportes']), 7)

    def test_rechaza_parametros_invalidos(self):
        for parametros in ['pagina=0', 'pagina=-1', 'pagina=abc', 'pagina=1&estado=otro', 'pagina=1&desde=2026-02-30', 'pagina=1&desde=2026-12-02&hasta=2026-12-01', 'pagina=1&buscar='+('x'*121)]:
            with self.subTest(parametros=parametros):
                _, codigo = self.consultar('?'+parametros)
                self.assertEqual(codigo, 400)

    def test_comodines_son_texto_y_no_amplian_la_busqueda(self):
        datos, _ = self.consultar('?pagina=1&buscar=100%25_literal')
        self.assertEqual([r['id_reporte'] for r in datos['reportes']], [144])

    def test_formato_anterior_sigue_disponible_para_la_app_movil(self):
        datos, codigo = self.consultar('')
        self.assertEqual(codigo, 200)
        self.assertIsInstance(datos, list)
        self.assertEqual(len(datos), 47)
