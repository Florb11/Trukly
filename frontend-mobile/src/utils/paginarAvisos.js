export function paginarAvisos(avisos, pagina) {
  const totalPaginas = Math.max(1, Math.ceil(avisos.length / 10));
  const paginaActual = Math.max(1, Math.min(pagina, totalPaginas));
  return { totalPaginas, paginaActual, avisosPagina: avisos.slice((paginaActual - 1) * 10, paginaActual * 10) };
}
