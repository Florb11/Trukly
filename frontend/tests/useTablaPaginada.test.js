import test from "node:test";
import assert from "node:assert/strict";
import { createElement, useState } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import useTablaPaginada from "../src/hooks/useTablaPaginada.js";

test("cambiar y quitar filtros vuelve a la primera página sin restaurar una página vieja", () => {
  const filas = Array.from({ length: 100 }, (_, i) => ({ id: i + 1 }));
  const paginas = [];
  function Escenario() {
    const [paso, setPaso] = useState(0);
    const filtro = paso === 2 ? "pendiente" : "todos";
    const tabla = useTablaPaginada(filas, { id: "id", filtros: [filtro] });
    if (paso === 0) {
      tabla.irAPagina(4);
      setPaso(1);
    } else if (paso < 4) {
      paginas.push(tabla.pagina);
      setPaso(paso + 1);
    }
    return createElement("span", null, tabla.pagina);
  }
  assert.equal(renderToStaticMarkup(createElement(Escenario)), "<span>1</span>");
  assert.deepEqual(paginas, [4, 1, 1]);
});

test("reducir datos ajusta la página y agregar un registro permite volver a ver el más nuevo", () => {
  const filas = Array.from({ length: 21 }, (_, i) => ({ id: i + 1 }));
  const observadas = [];
  function Escenario() {
    const [paso, setPaso] = useState(0);
    const datos = paso === 2 ? filas.slice(1) : paso >= 3 ? [...filas, { id: 22 }] : filas;
    const tabla = useTablaPaginada(datos, { id: "id" });
    if (paso === 0) tabla.irAPagina(2);
    else observadas.push({ pagina: tabla.pagina, primera: tabla.filas[0].id, cantidad: tabla.filas.length });
    if (paso === 3) tabla.irAPagina(1);
    if (paso < 4) setPaso(paso + 1);
    return createElement("span", null, tabla.filas[0].id);
  }
  assert.equal(renderToStaticMarkup(createElement(Escenario)), "<span>22</span>");
  assert.deepEqual(observadas[0], { pagina: 2, primera: 1, cantidad: 1 });
  assert.deepEqual(observadas[1], { pagina: 1, primera: 21, cantidad: 20 });
  assert.equal(observadas.at(-1).primera, 22);
});
