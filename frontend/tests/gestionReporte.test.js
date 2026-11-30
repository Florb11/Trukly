import test from "node:test";
import assert from "node:assert/strict";
import { operacionGestionReporte } from "../src/utils/gestionReporte.js";

test("conserva el mecánico elegido al guardar En revisión desde la otra pestaña", () => {
  const seleccion = { estado: "en revision", idMecanico: "23" };
  const esperado = { ruta: "asignar-mecanico", datos: { Mecanico_Usuario_idUsuario: 23 } };
  assert.deepEqual(operacionGestionReporte({ ...seleccion, tab: "mecanico" }), esperado);
  assert.deepEqual(operacionGestionReporte({ ...seleccion, tab: "estado" }), esperado);
});

test("asignar mecánico desde Pendiente usa la operación que también inicia la revisión", () => {
  assert.equal(operacionGestionReporte({ tab: "mecanico", estado: "pendiente", idMecanico: "23" }).ruta, "asignar-mecanico");
});

test("bloquea En revisión sin una selección válida antes de enviar la solicitud", () => {
  for (const idMecanico of ["", null, undefined, "abc", "0", "-1", "23.5"]) {
    assert.throws(() => operacionGestionReporte({ tab: "estado", estado: "en revision", idMecanico }), /Seleccioná un mecánico activo/);
  }
});

test("permite conservar el mecánico que ya tenía asignado el reporte", () => {
  assert.deepEqual(operacionGestionReporte({ tab: "estado", estado: "en revision", idMecanico: 23 }).datos, { Mecanico_Usuario_idUsuario: 23 });
});

test("otros cambios de estado no asignan el mecánico seleccionado sin guardar", () => {
  for (const estado of ["pendiente", "cancelado"]) {
    assert.deepEqual(operacionGestionReporte({ tab: "estado", estado, idMecanico: "23" }), { ruta: "estado", datos: { estado } });
  }
});
