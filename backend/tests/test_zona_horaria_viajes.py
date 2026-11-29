import unittest
from datetime import date, datetime, timedelta, timezone
from types import SimpleNamespace
from unittest.mock import patch

from utils.fecha_operativa import ahora_utc, en_utc, hoy_operativo, iso_utc
from services.horas_viaje_service import limites_mes, resumen_horas, tiempo_viaje
from models.registro_ingreso_salida_model import RegistroIngresoSalidaModel
from models.viaje_cambio_model import ViajeCambioModel


class ZonaHorariaViajesTest(unittest.TestCase):
    def test_reloj_persistido_no_depende_de_la_zona_del_host(self):
        instante = datetime(2026, 12, 1, 1, 15, tzinfo=timezone.utc)
        with patch("utils.fecha_operativa.datetime") as reloj:
            reloj.now.return_value = instante
            self.assertEqual(ahora_utc(), datetime(2026, 12, 1, 1, 15))
            reloj.now.assert_called_once_with(timezone.utc)
        self.assertEqual(hoy_operativo(instante), date(2026, 11, 30))
        self.assertEqual(iso_utc(datetime(2026, 11, 30, 22, 15, tzinfo=timezone(timedelta(hours=-3)))), "2026-12-01T01:15:00Z")

    def test_historial_y_control_publican_el_mismo_instante_con_zona(self):
        instante = datetime(2026, 12, 1, 1, 15)
        control = RegistroIngresoSalidaModel(fecha_hora=instante, tipo_registro="ingreso")
        cambio = ViajeCambioModel(fecha_hora=instante, datos={}, actor_nombre="Operador")
        self.assertEqual(control.to_dict()["fecha_hora"], "2026-12-01T01:15:00Z")
        self.assertEqual(cambio.to_dict()["fecha_hora"], control.to_dict()["fecha_hora"])
        self.assertEqual(en_utc(instante).utcoffset(), timedelta(0))

    def test_mes_operativo_y_duracion_cruzan_medianoche_argentina(self):
        inicio = datetime(2026, 12, 1, 2, 30)  # 30/11, 23:30 de Argentina.
        fin = datetime(2026, 12, 1, 3, 30)     # 01/12, 00:30.
        viaje = SimpleNamespace(id_viaje=1, origen="A", destino="B", estado="finalizado",
            fecha_salida=date(2026, 11, 30), registros_horarios=[
                SimpleNamespace(tipo_registro="ingreso", fecha_hora=inicio),
                SimpleNamespace(tipo_registro="salida", fecha_hora=fin)])
        ahora = datetime(2026, 12, 2)
        self.assertEqual(tiempo_viaje(viaje, ahora)["duracion"], "1 h 00 min")
        self.assertEqual(resumen_horas([viaje], "2026-11", ahora)["segundos_confirmados"], 1800)
        self.assertEqual(resumen_horas([viaje], "2026-12", ahora)["segundos_confirmados"], 1800)
        self.assertEqual(limites_mes("2026-12"), (datetime(2026, 12, 1, 3), datetime(2027, 1, 1, 3)))


if __name__ == "__main__":
    unittest.main()
