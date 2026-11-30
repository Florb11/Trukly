import test from "node:test";
import assert from "node:assert/strict";
import { viajesMasRecientes, reportesMasRecientes } from "../src/utils/ordenChofer.js";

test("la última reasignación va arriba aunque el viaje tenga ID o salida anteriores", () => {
  const viajes = [
    { id_viaje: 50, fecha_salida: "2027-01-01", fecha_asignacion: "2026-11-29T12:00:00Z" },
    { id_viaje: 20, fecha_salida: "2026-12-01", fecha_asignacion: "2026-11-30T12:00:00Z" },
  ];
  assert.deepEqual(viajesMasRecientes(viajes).map(v => v.id_viaje), [20, 50]);
  assert.equal(viajes[0].id_viaje, 50);
});

test("sin fecha de asignación histórica se ordena por número de alta descendente", () => {
  assert.deepEqual(viajesMasRecientes([{ id_viaje: 20 }, { id_viaje: 50 }, { id_viaje: 30 }]).map(v => v.id_viaje), [50, 30, 20]);
});

test("reportes ordenados por fecha de creación y después por ID, sin usar resolución", () => {
  const reportes = [
    { id_reporte: 1, fecha_hora: "2026-11-29 12:00:00", fecha_resolucion: "2026-12-01 12:00:00" },
    { id_reporte: 2, fecha_hora: "2026-11-30 12:00:00" },
    { id_reporte: 3, fecha_hora: "2026-11-30 12:00:00" },
  ];
  assert.deepEqual(reportesMasRecientes(reportes).map(r => r.id_reporte), [3, 2, 1]);
  assert.equal(reportes[0].id_reporte, 1);
});
