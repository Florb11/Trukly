import test from "node:test";
import assert from "node:assert/strict";
import { hoyOperativo, relojOperativo, formatearHorario, formatearHorarioReporte } from "../src/utils/fechaOperativa.js";
import { relojOperativo as relojMobile, formatearHorarioReporte as formatearReporteMobile } from "../../frontend-mobile/src/utils/fechaOperativa.js";
import { regresoReal } from "../src/utils/regresoReal.js";
import { regresoReal as regresoMobile } from "../../frontend-mobile/src/utils/regresoReal.js";
import { notificationDate, notificationDay, notificationFullDate, notificationTime } from "../src/utils/notifications.js";
import { activityDate } from "../src/utils/analytics.js";

for (const zona of ["UTC", "America/Argentina/Buenos_Aires", "America/Los_Angeles", "Asia/Tokyo"]) {
  test(`los mismos instantes conservan el horario argentino con el navegador en ${zona}`, () => {
    const anterior = process.env.TZ;
    process.env.TZ = zona;
    try {
      for (const reloj of [relojOperativo, relojMobile]) {
        assert.equal(reloj("2026-12-01T01:20:30Z"), "2026-11-30T22:20:30");
        assert.equal(reloj("2026-11-30T22:20:30-03:00"), "2026-11-30T22:20:30");
        assert.equal(reloj("2026-12-01"), "2026-12-01");
        assert.equal(reloj("2026-11-30T22:20:30"), "2026-11-30T22:20:30");
      }
      for (const regreso of [regresoReal, regresoMobile]) {
        assert.equal(regreso({ fecha_regreso_real: "2026-12-01T01:20:30Z" }), "30/11/2026 22:20:30");
      }
      assert.equal(formatearHorario("2026-12-01T03:00:00Z", true), "01/12/2026 00:00:00");
      for (const formatearReporte of [formatearHorarioReporte, formatearReporteMobile]) {
        assert.equal(formatearReporte("2026-12-22 14:57:44", true), "22/12/2026 11:57:44");
        assert.equal(formatearReporte("2026-06-18 01:12:41"), "17/06/2026 22:12");
        assert.equal(formatearReporte("2026-12-22T11:57:44-03:00", true), "22/12/2026 11:57:44");
      }
      assert.equal(hoyOperativo(new Date("2026-01-01T02:59:59Z")), "2025-12-31");
      assert.equal(activityDate("2026-12-01T01:20:30Z"), "30/11/2026 · 22:20");
      const aviso = { fecha_iso: "2026-12-01T01:20:30" }; // Servidor anterior en UTC.
      assert.equal(notificationDate(aviso).toISOString(), "2026-12-01T01:20:30.000Z");
      assert.equal(notificationFullDate(aviso), "30/11/2026 22:20:30 (hora de Argentina)");
      assert.equal(notificationDay(aviso, new Date("2026-12-01T03:01:00Z")), "Ayer");
      assert.equal(notificationDay(aviso, new Date("2026-12-01T02:00:00Z")), "Hoy");
    } finally {
      if (anterior === undefined) delete process.env.TZ;
      else process.env.TZ = anterior;
    }
  });
}

test("un aviso recién creado no aparece tres horas en el futuro", (t) => {
  const instante = Date.parse("2026-12-01T01:20:30Z");
  t.mock.method(Date, "now", () => instante + 5 * 60000);
  for (const fecha_iso of ["2026-12-01T01:20:30Z", "2026-12-01T01:20:30", "2026-11-30T22:20:30-03:00"]) {
    assert.equal(notificationTime({ fecha_iso }), "hace 5 minutos");
  }
  assert.equal(notificationDate({ fecha_iso: "incorrecta" }), null);
  assert.equal(formatearHorario("incorrecta"), "Sin registro");
});
