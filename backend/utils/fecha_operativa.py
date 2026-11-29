from datetime import datetime, time, timedelta, timezone

# Operación en Argentina (UTC-3); no depende de que Railway use UTC.
ZONA_OPERATIVA = timezone(timedelta(hours=-3))


def hoy_operativo(ahora=None):
    return (ahora or datetime.now(timezone.utc)).astimezone(ZONA_OPERATIVA).date()


def ahora_utc():
    """DATETIME de la base: UTC sin tzinfo, independiente del reloj local del host."""
    return datetime.now(timezone.utc).replace(tzinfo=None)


def en_utc(valor):
    """Los DATETIME sin zona del servidor publicado corresponden a UTC."""
    return (valor.replace(tzinfo=timezone.utc) if valor.tzinfo is None
            else valor.astimezone(timezone.utc))


def iso_utc(valor):
    return en_utc(valor).isoformat().replace("+00:00", "Z") if valor else None


def limite_operativo_utc(valor):
    """Medianoche argentina como DATETIME UTC para comparar con la base."""
    return datetime.combine(valor, time(), ZONA_OPERATIVA).astimezone(timezone.utc).replace(tzinfo=None)
