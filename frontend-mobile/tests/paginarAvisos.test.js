import test from 'node:test';
import assert from 'node:assert/strict';
import { paginarAvisos } from '../src/utils/paginarAvisos.js';

const avisos = Array.from({ length: 21 }, (_, i) => ({ id: i + 1 }));
test('recorre los avisos en páginas de diez sin repetir ni perder registros', () => {
  const paginas = [1, 2, 3].map(pagina => paginarAvisos(avisos, pagina));
  assert.deepEqual(paginas.map(p => p.avisosPagina.length), [10, 10, 1]);
  assert.deepEqual(paginas.flatMap(p => p.avisosPagina), avisos);
  assert.ok(paginas.every(p => p.totalPaginas === 3));
});
test('vuelve a una página válida si disminuyen los avisos sin leer', () => {
  const resultado = paginarAvisos(avisos.slice(0, 10), 3);
  assert.equal(resultado.paginaActual, 1);
  assert.equal(resultado.totalPaginas, 1);
  assert.equal(resultado.avisosPagina.length, 10);
});
test('la lista vacía no genera una página cero', () => {
  assert.deepEqual(paginarAvisos([], 3), { totalPaginas: 1, paginaActual: 1, avisosPagina: [] });
});
