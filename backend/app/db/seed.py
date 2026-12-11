# SUMMARY: Inicializa catálogos obligatorios sin duplicar registros existentes.
"""Semillas de roles, cargos y horarios para SystemBioTrack."""

from sqlalchemy.orm import Session

from app.db.models import Cargo, Horario, Rol


ROLES_BASE = ("Superadmin", "Administrador", "Operador", "Dirección")
CARGOS_BASE = ("Administrativo", "Docente")
HORARIOS_BASE = (
    ("Mañana", "07:00:00", "12:00:00", 15),
    ("Tarde", "13:00:00", "17:00:00", 15),
    ("Mixto", "08:00:00", "16:00:00", 15),
)


def inicializar_catalogos(db: Session) -> None:
    """Crea roles, cargos y horarios institucionales si no existen."""

    for nombre in ROLES_BASE:
        if not db.query(Rol).filter(Rol.nombre_rol == nombre).first():
            db.add(Rol(nombre_rol=nombre))

    for nombre in CARGOS_BASE:
        if not db.query(Cargo).filter(Cargo.nombre_cargo == nombre).first():
            db.add(Cargo(nombre_cargo=nombre))

    for nombre, entrada, salida, tolerancia in HORARIOS_BASE:
        if not db.query(Horario).filter(Horario.nombre_horario == nombre).first():
            from datetime import time

            hora_entrada = time.fromisoformat(entrada)
            hora_salida = time.fromisoformat(salida)
            db.add(Horario(
                nombre_horario=nombre,
                hora_entrada_teorica=hora_entrada,
                hora_salida_teorica=hora_salida,
                minutos_tolerancia=tolerancia,
            ))

    db.commit()
