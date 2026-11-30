import { FiChevronLeft, FiChevronRight } from "react-icons/fi";
import "./PaginacionTabla.css";

export default function PaginacionTabla({ tabla, nombre = "registros", cargando = false }) {
  return <footer className="trukly-pagination">
    <span aria-live="polite">{cargando ? "Actualizando…" : `${tabla.desde}–${tabla.hasta} de ${tabla.total} ${nombre}`}</span>
    <nav aria-label={`Páginas de ${nombre}`}>
      <button type="button" disabled={cargando || tabla.pagina <= 1} onClick={() => tabla.irAPagina(tabla.pagina - 1)}><FiChevronLeft aria-hidden="true" />Anterior</button>
      <span>Página {tabla.pagina} de {tabla.totalPaginas}</span>
      <button type="button" disabled={cargando || tabla.pagina >= tabla.totalPaginas} onClick={() => tabla.irAPagina(tabla.pagina + 1)}>Siguiente<FiChevronRight aria-hidden="true" /></button>
    </nav>
  </footer>;
}
