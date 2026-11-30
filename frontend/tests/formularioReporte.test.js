import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { createServer } from "vite";

let servidor;
let Formulario;
before(async () => {
  servidor = await createServer({ server: { middlewareMode: true, hmr: false }, appType: "custom" });
  Formulario = (await servidor.ssrLoadModule("/src/components/CambiarEstadoReporteModal.jsx")).default;
});
after(async () => { await servidor?.close(); });

const dibujar = (perfil, nuevoEstado) => renderToStaticMarkup(createElement(Formulario, {
  perfil, nuevoEstado, reporte: { id_reporte: 17, estado: "pendiente" },
  idMecanico: "23", motivo: "Reporte duplicado", guardando: false,
  onChange() {}, onSubmit() {}, onClose() {}, onMecanicoChange() {}, onMotivoChange() {},
}));

for (const perfil of ["admin", "operador"]) {
  test(`${perfil}: un único formulario, sin pestaña duplicada, muestra el mecánico solo En revisión`, () => {
    const html = dibujar(perfil, "en revision");
    assert.equal((html.match(/<form\b/g) || []).length, 1);
    assert.ok(html.includes("Mecánico responsable"));
    assert.ok(!html.includes("Asignar mecánico</button>"));
    assert.ok(!html.includes("Motivo de cancelación"));
    assert.ok(!dibujar(perfil, "pendiente").includes("Mecánico responsable"));
  });

  test(`${perfil}: cancelar muestra motivo obligatorio y confirmación, sin pedir nota de reparación`, () => {
    const html = dibujar(perfil, "cancelado");
    assert.match(html, /<textarea[^>]*required=""[^>]*maxLength="255"/);
    assert.ok(html.includes("Motivo de cancelación"));
    assert.ok(html.includes("Reporte duplicado"));
    assert.ok(html.includes("Antes de cancelar te pediremos confirmación"));
    assert.ok(!html.includes("Mecánico responsable"));
    assert.ok(!html.includes("Nota de reparación"));
  });
}
