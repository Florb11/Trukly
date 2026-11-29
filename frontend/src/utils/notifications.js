import { formatearHorario, hoyOperativo, ZONA_OPERATIVA } from "./fechaOperativa.js";

export function notificationCategory(tipo = "") {
  if (/viaje|admin_cancelacion|admin_control/.test(tipo || "")) return "Viajes";
  if (/reporte|admin_falla/.test(tipo || "")) return "Reportes";
  if (/licencia/.test(tipo || "")) return "Licencia";
  return "Sistema";
}

export function notificationDate(item) {
  const texto = (item.fecha_iso || item.fecha_hora || "").replace(" ", "T");
  // Compatibilidad con el servidor anterior, que publicaba su DATETIME UTC sin zona.
  const fecha = new Date(texto && !/(?:Z|[+-]\d{2}:?\d{2})$/i.test(texto) ? `${texto}Z` : texto);
  return Number.isNaN(fecha.getTime()) ? null : fecha;
}

export function notificationFullDate(item) {
  const fecha = notificationDate(item);
  return fecha ? `${formatearHorario(fecha.toISOString(), true)} (hora de Argentina)` : "Sin fecha";
}

export function notificationDay(item, ahora = new Date()) {
  const fecha = notificationDate(item);
  if (!fecha) return "Otros avisos";
  const ayer = new Date(ahora.getTime() - 86400000);
  if (hoyOperativo(fecha) === hoyOperativo(ahora)) return "Hoy";
  if (hoyOperativo(fecha) === hoyOperativo(ayer)) return "Ayer";
  return fecha.toLocaleDateString("es-AR", { timeZone: ZONA_OPERATIVA, day: "numeric", month: "long", year: "numeric" });
}

export function notificationTime(item) {
  const fecha = notificationDate(item);
  if (!fecha) return item.fecha_hora || "Sin fecha";
  const minutos = Math.round((fecha.getTime() - Date.now()) / 60000);
  const formatter = new Intl.RelativeTimeFormat("es-AR", { numeric: "auto" });
  if (Math.abs(minutos) < 60) return formatter.format(minutos, "minute");
  if (Math.abs(minutos) < 1440) return formatter.format(Math.round(minutos / 60), "hour");
  return fecha.toLocaleDateString("es-AR", { timeZone: ZONA_OPERATIVA, day: "numeric", month: "short" });
}

export function notificationsPath(pathname) {
  const base = ["dashboardAdmin", "dashboardOperator", "dashboardTrucker", "dashboardMechanic"]
    .find((segment) => pathname.startsWith(`/${segment}/`) || pathname === `/${segment}`);
  return base ? `/${base}/notificaciones` : "/";
}
