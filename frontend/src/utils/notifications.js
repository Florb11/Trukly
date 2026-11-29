export function notificationCategory(tipo = "") {
  if (/viaje|admin_cancelacion|admin_control/.test(tipo || "")) return "Viajes";
  if (/reporte|admin_falla/.test(tipo || "")) return "Reportes";
  if (/licencia/.test(tipo || "")) return "Licencia";
  return "Sistema";
}

export function notificationDate(item) {
  const fecha = new Date(item.fecha_iso || item.fecha_hora?.replace(" ", "T") || "");
  return Number.isNaN(fecha.getTime()) ? null : fecha;
}

export function notificationDay(item, ahora = new Date()) {
  const fecha = notificationDate(item);
  if (!fecha) return "Otros avisos";
  const ayer = new Date(ahora);
  ayer.setDate(ayer.getDate() - 1);
  if (fecha.toDateString() === ahora.toDateString()) return "Hoy";
  if (fecha.toDateString() === ayer.toDateString()) return "Ayer";
  return fecha.toLocaleDateString("es-AR", { day: "numeric", month: "long", year: "numeric" });
}

export function notificationTime(item) {
  const fecha = notificationDate(item);
  if (!fecha) return item.fecha_hora || "Sin fecha";
  const minutos = Math.round((fecha.getTime() - Date.now()) / 60000);
  const formatter = new Intl.RelativeTimeFormat("es-AR", { numeric: "auto" });
  if (Math.abs(minutos) < 60) return formatter.format(minutos, "minute");
  if (Math.abs(minutos) < 1440) return formatter.format(Math.round(minutos / 60), "hour");
  return fecha.toLocaleDateString("es-AR", { day: "numeric", month: "short" });
}

export function notificationsPath(pathname) {
  const base = ["dashboardAdmin", "dashboardOperator", "dashboardTrucker", "dashboardMechanic"]
    .find((segment) => pathname.startsWith(`/${segment}/`) || pathname === `/${segment}`);
  return base ? `/${base}/notificaciones` : "/";
}
