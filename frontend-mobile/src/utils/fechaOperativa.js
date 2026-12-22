export const ZONA_OPERATIVA = "America/Argentina/Buenos_Aires";

export function hoyOperativo(ahora = new Date()) {
  const partes = new Intl.DateTimeFormat("en", { timeZone: ZONA_OPERATIVA, year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(ahora);
  const valor = (tipo) => partes.find((parte) => parte.type === tipo).value;
  return `${valor("year")}-${valor("month")}-${valor("day")}`;
}

// Las fechas de calendario no son instantes. Las respuestas antiguas sin zona
// conservan su reloj; los instantes con Z/offset se muestran siempre en Argentina.
export function relojOperativo(valor) {
  const texto = String(valor || "").replace(" ", "T");
  if (!/^\d{4}-\d{2}-\d{2}(?:T\d{2}:\d{2})?/.test(texto)) return "";
  if (!/(?:Z|[+-]\d{2}:?\d{2})$/i.test(texto)) return texto;
  const instante = new Date(texto);
  if (!Number.isFinite(instante.getTime())) return "";
  const partes = new Intl.DateTimeFormat("en", {
    timeZone: ZONA_OPERATIVA, year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23",
  }).formatToParts(instante);
  const parte = (tipo) => partes.find((p) => p.type === tipo).value;
  return `${parte("year")}-${parte("month")}-${parte("day")}T${parte("hour")}:${parte("minute")}:${parte("second")}`;
}

export function formatearHorario(valor, segundos = false) {
  const reloj = relojOperativo(valor);
  if (!reloj) return "Sin registro";
  const [fecha, hora] = reloj.split("T");
  return `${fecha.split("-").reverse().join("/")}${hora ? ` ${hora.slice(0, segundos ? 8 : 5)}` : ""}`;
}

export function formatearHorarioReporte(valor, segundos = false) {
  // La API de reportes devuelve el DATETIME en UTC sin indicar la zona.
  const sinZona = typeof valor === "string" && /^\d{4}-\d{2}-\d{2}[ T]\d{2}:\d{2}:\d{2}$/.test(valor);
  return formatearHorario(sinZona ? `${valor}Z` : valor, segundos);
}
