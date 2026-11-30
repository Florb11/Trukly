import { useState } from "react";
import { ordenarTabla, paginarTabla } from "../utils/paginacionTabla.js";

// Recibe el listado completo ya filtrado; nunca filtra únicamente la página visible.
export default function useTablaPaginada(registros, opciones = {}) {
  const clave = JSON.stringify(opciones.filtros || []);
  const [navegacion, setNavegacion] = useState({ clave, pagina: 1 });
  const tabla = paginarTabla(ordenarTabla(registros, opciones), navegacion.clave === clave ? navegacion.pagina : 1, opciones.porPagina || 20);
  // Ajustar antes de renderizar evita páginas vacías al filtrar o quitar la última fila.
  if (navegacion.clave !== clave || navegacion.pagina !== tabla.pagina) {
    setNavegacion({ clave, pagina: tabla.pagina });
  }
  return { ...tabla, irAPagina: (pagina) => setNavegacion({ clave, pagina }) };
}
