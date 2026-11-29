from utils.fecha_operativa import iso_utc
from db_instance import db
from html import unescape


class RegistroIngresoSalidaModel(db.Model):
    __tablename__ = "RegistroIngresoSalida"

    id_registro = db.Column(db.Integer, primary_key=True, autoincrement=True)
    fecha_hora = db.Column(db.DateTime, nullable=False)
    tipo_registro = db.Column(db.String(45), nullable=False)
    observacion = db.Column(db.String(100))
    
    # Clave foranea
    Viaje_id_viaje = db.Column(
        db.Integer,
        db.ForeignKey("Viaje.id_viaje"),
        nullable=False
    )

    @property
    def observacion_texto(self):
        return unescape(self.observacion) if self.observacion is not None else None

    def to_dict(self):
        return {
            "id_registro": self.id_registro,
            "fecha_hora": iso_utc(self.fecha_hora),
            "tipo_registro": self.tipo_registro,
            "observacion": self.observacion_texto,
            "Viaje_id_viaje": self.Viaje_id_viaje
        }
