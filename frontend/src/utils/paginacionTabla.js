const obtener = (registro, campo) => campo?.split(".").reduce((valor, parte) => valor?.[parte], registro);

export function ordenarTabla(registros, { id, fecha, conservarOrden = false } = {}) {
  if (conservarOrden) return [...registros];
  const instante = (registro) => {
    const valor = obtener(registro, fecha);
    const tiempo = valor ? Date.parse(valor) : NaN;
    return Number.isFinite(tiempo) ? tiempo : 0;
  };
  return [...registros].sort((a, b) =>
    instante(b) - instante(a) || (Number(obtener(b, id)) || 0) - (Number(obtener(a, id)) || 0));
}

export function paginarTabla(registros, pagina = 1, porPagina = 20) {
  const total = registros.length;
  const totalPaginas = Math.max(1, Math.ceil(total / porPagina));
  const paginaActual = Math.min(totalPaginas, Math.max(1, Math.trunc(Number(pagina)) || 1));
  const inicio = (paginaActual - 1) * porPagina;
  return {
    filas: registros.slice(inicio, inicio + porPagina),
    pagina: paginaActual, total, totalPaginas, porPagina,
    desde: total ? inicio + 1 : 0, hasta: Math.min(inicio + porPagina, total),
  };
}
