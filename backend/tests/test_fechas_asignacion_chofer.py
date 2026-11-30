import unittest
from datetime import datetime
from types import SimpleNamespace
from unittest.mock import patch, MagicMock
from services.viaje_cambios_service import fechas_asignacion


class FechasAsignacionChoferTest(unittest.TestCase):
    def test_usa_reasignacion_y_no_ediciones_o_aceptaciones_posteriores(self):
        fecha = datetime(2026, 11, 30, 12)
        eventos = [
            SimpleNamespace(id_viaje=20, fecha_hora=datetime(2026, 11, 30, 14), datos={"cambios": {"estado": {"despues": "aceptado"}}}),
            SimpleNamespace(id_viaje=20, fecha_hora=datetime(2026, 11, 30, 13), datos={"cambios": {"Chofer_Usuario_idUsuario": {"despues": 99}}}),
            SimpleNamespace(id_viaje=20, fecha_hora=fecha, datos={"cambios": {"Chofer_Usuario_idUsuario": {"antes": 99, "despues": 17}}}),
            SimpleNamespace(id_viaje=20, fecha_hora=datetime(2026, 11, 29), datos={"cambios": {"Chofer_Usuario_idUsuario": {"despues": 17}}}),
        ]
        modelo = MagicMock()
        modelo.query.filter.return_value.order_by.return_value.all.return_value = eventos
        with patch('services.viaje_cambios_service.ViajeCambioModel', modelo):
            self.assertEqual(fechas_asignacion([SimpleNamespace(id_viaje=20)], 17), {20: fecha})

    def test_sin_viajes_no_consulta_historial(self):
        with patch('services.viaje_cambios_service.ViajeCambioModel') as modelo:
            self.assertEqual(fechas_asignacion([], 17), {})
            modelo.query.filter.assert_not_called()
