import test from "node:test";
import assert from "node:assert/strict";
import { ordenarTabla, paginarTabla } from "../src/utils/paginacionTabla.js";

test("mil registros se recorren de 20 en 20, sin perder ni duplicar el historial", () => {
  const originales = Array.from({ length: 1003 }, (_, i) => ({ id_usuario: i + 1 }));
  const ordenados = ordenarTabla(originales, { id: "id_usuario" });
  const vistos = [];
  for (let pagina = 1; pagina <= 51; pagina++) {
    const tabla = paginarTabla(ordenados, pagina);
    assert.equal(tabla.total, 1003);
    assert.equal(tabla.totalPaginas, 51);
    assert.ok(tabla.filas.length <= 20);
    vistos.push(...tabla.filas.map((fila) => fila.id_usuario));
  }
  assert.deepEqual(vistos, Array.from({ length: 1003 }, (_, i) => 1003 - i));
  assert.equal(originales[0].id_usuario, 1);
});

test("buscar un registro de otra página funciona al filtrar todo antes de paginar", () => {
  const filas = Array.from({ length: 150 }, (_, i) => ({ id_reporte: i + 1, estado: i < 10 ? "pendiente" : "resuelto" }));
  const filtrados = filas.filter((fila) => fila.estado === "pendiente");
  const tabla = paginarTabla(ordenarTabla(filtrados, { id: "id_reporte" }));
  assert.equal(tabla.total, 10);
  assert.deepEqual(tabla.filas.map((fila) => fila.id_reporte), [10, 9, 8, 7, 6, 5, 4, 3, 2, 1]);
  assert.equal(filas.length, 150);
});

test("orden estable por alta, sin ordenar los viajes por su salida prevista", () => {
  const tabla = ordenarTabla([
    { id_viaje: 30, fecha_salida: "2027-01-01" },
    { id_viaje: 31, fecha_salida: "2026-12-01" },
  ], { id: "id_viaje" });
  assert.deepEqual(tabla.map((fila) => fila.id_viaje), [31, 30]);
});

test("fecha de creación o asignación tiene prioridad y desempata por ID", () => {
  const tabla = ordenarTabla([
    { id_viaje: 50, fecha_asignacion: "2026-11-01T10:00:00Z" },
    { id_viaje: 20, fecha_asignacion: "2026-11-30T10:00:00Z" },
    { id_viaje: 21, fecha_asignacion: "2026-11-30T10:00:00Z" },
  ], { id: "id_viaje", fecha: "fecha_asignacion" });
  assert.deepEqual(tabla.map((fila) => fila.id_viaje), [21, 20, 50]);
});

test("mantenimiento admite camiones anidados y fechas ausentes o inválidas", () => {
  const filas = [{ camion: { id_camion: 2 } }, { camion: { id_camion: 10 } }, { camion: { id_camion: 5 }, fecha_hora: "inválida" }];
  assert.deepEqual(ordenarTabla(filas, { id: "camion.id_camion", fecha: "fecha_hora" }).map((fila) => fila.camion.id_camion), [10, 5, 2]);
});

test("al quitar el último registro de una página vuelve a la última página existente", () => {
  const tabla = paginarTabla(Array.from({ length: 20 }, (_, i) => i), 2);
  assert.equal(tabla.pagina, 1);
  assert.equal(tabla.desde, 1);
  assert.equal(tabla.hasta, 20);
});

test("sin resultados y páginas fuera de rango tienen navegación y conteos válidos", () => {
  assert.deepEqual(paginarTabla([], 999), { filas: [], pagina: 1, total: 0, totalPaginas: 1, porPagina: 20, desde: 0, hasta: 0 });
  assert.equal(paginarTabla([1, 2], -10).pagina, 1);
  assert.equal(paginarTabla([1, 2], "inválida").pagina, 1);
});

test("los rankings pueden conservar su criterio de orden", () => {
  const ranking = [{ id_usuario: 1, viajes: 100 }, { id_usuario: 10, viajes: 2 }];
  assert.deepEqual(ordenarTabla(ranking, { conservarOrden: true }), ranking);
});
