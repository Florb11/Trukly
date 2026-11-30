from datetime import date, datetime, time, timedelta
from math import ceil
from sqlalchemy import String, cast, or_, func
from models.reporte_model import ReporteModel
from models.camion_model import CamionModel


def paginar_reportes_chofer(id_chofer, args):
    pagina_texto = args.get("pagina", "1")
    if not pagina_texto.isascii() or not pagina_texto.isdigit() or len(pagina_texto) > 9 or int(pagina_texto) < 1:
        raise ValueError("La página debe ser un número entero positivo.")
    pagina = int(pagina_texto)
    estado = args.get("estado", "todos").strip().lower()
    if estado not in {"todos", "pendiente", "en revision", "resuelto", "cancelado"}:
        raise ValueError("El estado seleccionado no es válido.")
    buscar = args.get("buscar", "").strip()
    if len(buscar) > 120:
        raise ValueError("La búsqueda admite hasta 120 caracteres.")
    fechas = {}
    for campo in ("desde", "hasta"):
        valor = args.get(campo, "")
        if valor:
            try:
                fecha = date.fromisoformat(valor)
                if fecha.isoformat() != valor or fecha == date.max:
                    raise ValueError()
                fechas[campo] = fecha
            except ValueError:
                raise ValueError("Ingresá fechas válidas con formato año-mes-día.") from None
    if fechas.get("desde") and fechas.get("hasta") and fechas["desde"] > fechas["hasta"]:
        raise ValueError("La fecha Desde no puede ser posterior a Hasta.")

    consulta = ReporteModel.query.filter_by(Chofer_Usuario_idUsuario=id_chofer)
    if estado != "todos":
        estados = ("en revision", "en_reparacion") if estado == "en revision" else (estado,)
        consulta = consulta.filter(func.lower(ReporteModel.estado).in_(estados))
    if buscar:
        texto = "%" + buscar.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_") + "%"
        consulta = consulta.outerjoin(CamionModel, ReporteModel.Camion_id_camion == CamionModel.id_camion).filter(or_(
            cast(ReporteModel.id_reporte, String).ilike(texto, escape="\\"),
            ReporteModel.descripcion.ilike(texto, escape="\\"),
            ReporteModel.estado.ilike(texto, escape="\\"),
            cast(ReporteModel.Camion_id_camion, String).ilike(texto, escape="\\"),
            CamionModel.matricula.ilike(texto, escape="\\"),
            CamionModel.marca.ilike(texto, escape="\\"),
            CamionModel.modelo.ilike(texto, escape="\\"),
        ))
    if fechas.get("desde"):
        consulta = consulta.filter(ReporteModel.fecha_hora >= datetime.combine(fechas["desde"], time.min))
    if fechas.get("hasta"):
        consulta = consulta.filter(ReporteModel.fecha_hora < datetime.combine(fechas["hasta"] + timedelta(days=1), time.min))
    total = consulta.count()
    por_pagina = 20
    total_paginas = max(1, ceil(total / por_pagina))
    pagina = min(pagina, total_paginas)
    filas = consulta.order_by(ReporteModel.fecha_hora.desc(), ReporteModel.id_reporte.desc()).offset((pagina - 1) * por_pagina).limit(por_pagina).all()
    return filas, {"pagina": pagina, "por_pagina": por_pagina, "total": total, "total_paginas": total_paginas}
