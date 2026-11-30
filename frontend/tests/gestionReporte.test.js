import test from "node:test";
import assert from "node:assert/strict";
import { operacionGestionReporte } from "../src/utils/gestionReporte.js";

test("En revisión asigna el mecánico y cambia el estado con una única operación", () => {
  assert.deepEqual(operacionGestionReporte({ estado: "en revision", idMecanico: "23" }), {
    ruta: "asignar-mecanico", datos: { Mecanico_Usuario_idUsuario: 23 },
  });
});

test("bloquea En revisión sin una selección válida antes de enviar la solicitud", () => {
  for (const idMecanico of ["", null, undefined, "abc", "0", "-1", "23.5"]) {
    assert.throws(() => operacionGestionReporte({ estado: "en revision", idMecanico }), /Seleccioná un mecánico activo/);
  }
});

test("permite conservar el mecánico que ya tenía asignado el reporte", () => {
  assert.deepEqual(operacionGestionReporte({ estado: "en revision", idMecanico: 23 }).datos, { Mecanico_Usuario_idUsuario: 23 });
});

test("cancelar guarda el motivo sin asignar un mecánico ni sobrescribir la nota de reparación", () => {
  assert.deepEqual(operacionGestionReporte({ estado: "cancelado", idMecanico: "23", motivoCancelacion: "  Reporte duplicado  " }), {
    ruta: "estado", datos: { estado: "cancelado", motivo_cancelacion: "Reporte duplicado" },
  });
});

test("cancelar exige un motivo de hasta 255 caracteres", () => {
  for (const motivoCancelacion of ["", "   ", null, undefined, 123, "x".repeat(256)]) {
    assert.throws(() => operacionGestionReporte({ estado: "cancelado", motivoCancelacion }), /motivo de cancelación/);
  }
  const motivo = "x".repeat(255);
  assert.equal(operacionGestionReporte({ estado: "cancelado", motivoCancelacion: motivo }).datos.motivo_cancelacion, motivo);
});

test("Pendiente ignora las selecciones ocultas de mecánico y motivo", () => {
  assert.deepEqual(operacionGestionReporte({ estado: "pendiente", idMecanico: "23", motivoCancelacion: "Duplicado" }), {
    ruta: "estado", datos: { estado: "pendiente" },
  });
});

test("no permite resolver reportes desde la gestión del operador", () => {
  for (const estado of ["resuelto", "", "cualquier estado"]) {
    assert.throws(() => operacionGestionReporte({ estado }), /estado válido/);
  }
});
