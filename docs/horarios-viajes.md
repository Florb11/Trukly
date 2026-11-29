# Horarios de viajes

- `Viaje.fecha_salida` y `fecha_llegada` son fechas de calendario (`YYYY-MM-DD`). No se convierten entre zonas ni incluyen una hora planificada.
- Los eventos del historial, notificaciones y controles QR usan UTC al guardar un `DATETIME`, independientemente de la zona del servidor. La API publica sus instantes ISO 8601 con `Z`.
- Web y móvil muestran esos instantes en `America/Argentina/Buenos_Aires` (UTC−3), incluso si el dispositivo usa otra zona. La duración se calcula entre instantes UTC; el reparto mensual usa medianoche de Argentina, equivalente a las 03:00 UTC.
- La fecha operativa determina cuándo se habilita el QR de salida. Aceptar un viaje no inicia el cómputo de horas.

## Compatibilidad y publicación

Publicar backend, web y móvil para aplicar el contrato completo. El historial ya enviaba UTC con `Z`; los controles y `fecha_iso` de notificaciones ahora también lo hacen. El frontend conserva el reloj de respuestas antiguas de controles sin zona, y reconoce las notificaciones UTC del servidor anterior.

No se modifican filas históricas ni el esquema de la base. La lectura de los `DATETIME` existentes toma UTC, coherente con el servidor publicado que usa UTC y con el historial de cambios. Los datos importados o creados por un servidor configurado previamente con otra zona deben auditarse antes de convertirlos; un `DATETIME` sin zona no permite recuperar por sí solo ese origen.

Las pruebas usan SQLite en memoria y datos ficticios. No requieren acceder a la base publicada.
