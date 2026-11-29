import re
from datetime import datetime
from utils.fecha_operativa import limite_operativo_utc
from math import ceil

from sqlalchemy import or_

from models.notificacion_model import NotificacionModel


def consulta_usuario(id_usuario):
    return NotificacionModel.query.filter_by(Usuario_idUsuario=id_usuario, eliminada_en=None)


def sin_leer():
    return or_(NotificacionModel.leida.is_(False), NotificacionModel.leida.is_(None))


def resumen_usuario(id_usuario):
    consulta = consulta_usuario(id_usuario)
    total = consulta.count()
    pendientes = consulta.filter(sin_leer()).count()
    return {"total": total, "sin_leer": pendientes, "leidas": total - pendientes}


def ordenar(consulta, orden="recientes"):
    campos = (NotificacionModel.fecha_hora, NotificacionModel.id_notificacion)
    return consulta.order_by(*(campo.asc() if orden == "antiguas" else campo.desc() for campo in campos))


def listar_pagina(id_usuario, parametros):
    try:
        pagina = int(parametros.get("pagina", "1"))
        por_pagina = int(parametros.get("por_pagina", "10"))
    except (TypeError, ValueError):
        raise ValueError("La página y la cantidad de avisos deben ser números enteros.")
    if pagina < 1 or not 1 <= por_pagina <= 50:
        raise ValueError("La página debe ser mayor a cero y la cantidad debe estar entre 1 y 50.")

    estado = parametros.get("estado", "todas")
    orden = parametros.get("orden", "recientes")
    buscar = parametros.get("buscar", "").strip()
    mes = parametros.get("mes", "")
    if estado not in {"todas", "sin_leer", "leidas"}:
        raise ValueError("El filtro de lectura no es válido.")
    if orden not in {"recientes", "antiguas"}:
        raise ValueError("El orden de los avisos no es válido.")
    if len(buscar) > 120:
        raise ValueError("La búsqueda admite hasta 120 caracteres.")

    consulta = consulta_usuario(id_usuario)
    if estado == "sin_leer":
        consulta = consulta.filter(sin_leer())
    elif estado == "leidas":
        consulta = consulta.filter(NotificacionModel.leida.is_(True))
    if buscar:
        patron = "%" + buscar.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_") + "%"
        consulta = consulta.filter(or_(
            NotificacionModel.titulo.ilike(patron, escape="\\"),
            NotificacionModel.mensaje.ilike(patron, escape="\\"),
        ))
    if mes:
        try:
            if not re.fullmatch(r"\d{4}-\d{2}", mes):
                raise ValueError()
            inicio = datetime.strptime(mes, "%Y-%m")
            fin = datetime(inicio.year + 1, 1, 1) if inicio.month == 12 else datetime(inicio.year, inicio.month + 1, 1)
        except ValueError:
            raise ValueError("El mes debe tener el formato AAAA-MM y ser una fecha válida.")
        consulta = consulta.filter(NotificacionModel.fecha_hora >= limite_operativo_utc(inicio.date()), NotificacionModel.fecha_hora < limite_operativo_utc(fin.date()))

    total = consulta.count()
    total_paginas = max(1, ceil(total / por_pagina))
    pagina = min(pagina, total_paginas)
    filas = ordenar(consulta, orden).offset((pagina - 1) * por_pagina).limit(por_pagina).all()
    return filas, {"pagina": pagina, "por_pagina": por_pagina, "total": total, "total_paginas": total_paginas}
