# SUMMARY: Implementa reglas y persistencia del módulo de personal y horarios.
"""Servicios CRUD para empleados, cargos y horarios."""

from sqlalchemy.orm import Session

from app.db.models import Cargo, Empleado, Horario


CARGOS_PERMITIDOS = {"Administrativo", "Docente"}


class PersonalValidationError(ValueError):
    """Summary: Representa una validación administrativa rechazada."""


class PersonalNotFoundError(LookupError):
    """Summary: Representa una entidad inexistente."""


def normalizar_cedula_biometrica(cedula: str) -> int:
    """Summary: Convierte una cédula validada de solo dígitos a ID biométrico."""

    if not cedula.isdigit():
        raise PersonalValidationError("La cédula debe contener solamente dígitos")
    identificador = int(cedula)
    if identificador <= 0:
        raise PersonalValidationError("La cédula debe generar un identificador positivo")
    return identificador


def crear_cargo(db: Session, nombre_cargo: str) -> Cargo:
    """Summary: Crea un cargo limitado a los catálogos institucionales permitidos."""

    nombre = nombre_cargo.strip()
    if nombre not in CARGOS_PERMITIDOS:
        raise PersonalValidationError("Solo se permiten los cargos Administrativo y Docente")
    if db.query(Cargo).filter(Cargo.nombre_cargo == nombre).first():
        raise PersonalValidationError("El cargo ya existe")
    registro = Cargo(nombre_cargo=nombre)
    db.add(registro)
    db.commit()
    db.refresh(registro)
    return registro


def actualizar_cargo(db: Session, cargo_id: int, nombre_cargo: str) -> Cargo:
    """Summary: Actualiza un cargo existente si pertenece al catálogo permitido."""

    registro = db.query(Cargo).filter(Cargo.id == cargo_id).first()
    if not registro:
        raise PersonalNotFoundError("Cargo no encontrado")
    nombre = nombre_cargo.strip()
    if nombre not in CARGOS_PERMITIDOS:
        raise PersonalValidationError("Solo se permiten los cargos Administrativo y Docente")
    duplicado = db.query(Cargo).filter(Cargo.nombre_cargo == nombre, Cargo.id != cargo_id).first()
    if duplicado:
        raise PersonalValidationError("El cargo ya existe")
    registro.nombre_cargo = nombre
    db.commit()
    db.refresh(registro)
    return registro


def listar_cargos(db: Session) -> list[Cargo]:
    """Summary: Lista los cargos institucionales ordenados por nombre."""

    return db.query(Cargo).order_by(Cargo.nombre_cargo).all()


def crear_horario(db: Session, datos) -> Horario:
    """Summary: Crea un horario laboral y valida su rango horario."""

    if datos.hora_salida_teorica <= datos.hora_entrada_teorica:
        raise PersonalValidationError("La salida debe ser posterior a la entrada")
    duplicado = db.query(Horario).filter(Horario.nombre_horario == datos.nombre_horario.strip()).first()
    if duplicado:
        raise PersonalValidationError("El horario ya existe")
    registro = Horario(
        nombre_horario=datos.nombre_horario.strip(),
        hora_entrada_teorica=datos.hora_entrada_teorica,
        hora_salida_teorica=datos.hora_salida_teorica,
        minutos_tolerancia=datos.minutos_tolerancia,
    )
    db.add(registro)
    db.commit()
    db.refresh(registro)
    return registro


def actualizar_horario(db: Session, horario_id: int, datos) -> Horario:
    """Summary: Actualiza parcialmente un horario laboral."""

    registro = db.query(Horario).filter(Horario.id == horario_id).first()
    if not registro:
        raise PersonalNotFoundError("Horario no encontrado")

    if datos.nombre_horario is not None:
        nombre = datos.nombre_horario.strip()
        duplicado = db.query(Horario).filter(Horario.nombre_horario == nombre, Horario.id != horario_id).first()
        if duplicado:
            raise PersonalValidationError("El horario ya existe")
        registro.nombre_horario = nombre
    if datos.hora_entrada_teorica is not None:
        registro.hora_entrada_teorica = datos.hora_entrada_teorica
    if datos.hora_salida_teorica is not None:
        registro.hora_salida_teorica = datos.hora_salida_teorica
    if datos.minutos_tolerancia is not None:
        registro.minutos_tolerancia = datos.minutos_tolerancia
    if registro.hora_salida_teorica <= registro.hora_entrada_teorica:
        raise PersonalValidationError("La salida debe ser posterior a la entrada")

    db.commit()
    db.refresh(registro)
    return registro


def listar_horarios(db: Session) -> list[Horario]:
    """Summary: Lista los horarios institucionales."""

    return db.query(Horario).order_by(Horario.hora_entrada_teorica).all()


def crear_empleado(db: Session, datos) -> Empleado:
    """Summary: Crea un empleado y deriva su ID biométrico desde la cédula."""

    cedula = datos.cedula.strip()
    if db.query(Empleado).filter(Empleado.cedula == cedula).first():
        raise PersonalValidationError("La cédula ya está registrada")
    if not db.query(Cargo).filter(Cargo.id == datos.cargo_id).first():
        raise PersonalValidationError("El cargo no existe")
    if not db.query(Horario).filter(Horario.id == datos.horario_id).first():
        raise PersonalValidationError("El horario no existe")

    identificador = datos.id_empleado_biometrico or normalizar_cedula_biometrica(cedula)
    if db.query(Empleado).filter(Empleado.id_empleado_biometrico == identificador).first():
        raise PersonalValidationError("El identificador biométrico ya está registrado")

    registro = Empleado(
        nombre=datos.nombre.strip(),
        apellido=datos.apellido.strip(),
        cedula=cedula,
        id_empleado_biometrico=identificador,
        cargo_id=datos.cargo_id,
        horario_id=datos.horario_id,
        activo=True,
    )
    db.add(registro)
    db.commit()
    db.refresh(registro)
    return registro


def actualizar_empleado(db: Session, empleado_id: int, datos) -> Empleado:
    """Summary: Actualiza parcialmente un empleado sin borrar su historial."""

    registro = db.query(Empleado).filter(Empleado.id == empleado_id).first()
    if not registro:
        raise PersonalNotFoundError("Empleado no encontrado")

    if datos.cedula is not None:
        cedula = datos.cedula.strip()
        if db.query(Empleado).filter(Empleado.cedula == cedula, Empleado.id != empleado_id).first():
            raise PersonalValidationError("La cédula ya está registrada")
        registro.cedula = cedula

    if datos.nombre is not None:
        registro.nombre = datos.nombre.strip()
    if datos.apellido is not None:
        registro.apellido = datos.apellido.strip()

    if datos.cargo_id is not None:
        if not db.query(Cargo).filter(Cargo.id == datos.cargo_id).first():
            raise PersonalValidationError("El cargo no existe")
        registro.cargo_id = datos.cargo_id

    if datos.horario_id is not None:
        if not db.query(Horario).filter(Horario.id == datos.horario_id).first():
            raise PersonalValidationError("El horario no existe")
        registro.horario_id = datos.horario_id

    if datos.id_empleado_biometrico is not None:
        identificador = datos.id_empleado_biometrico
        duplicado = db.query(Empleado).filter(
            Empleado.id_empleado_biometrico == identificador,
            Empleado.id != empleado_id,
        ).first()
        if duplicado:
            raise PersonalValidationError("El identificador biométrico ya está registrado")
        registro.id_empleado_biometrico = identificador

    if datos.activo is not None:
        registro.activo = datos.activo

    db.commit()
    db.refresh(registro)
    return registro


def listar_empleados(db: Session, solo_activos: bool = False) -> list[Empleado]:
    """Summary: Lista empleados con filtro opcional de baja lógica."""

    consulta = db.query(Empleado)
    if solo_activos:
        consulta = consulta.filter(Empleado.activo.is_(True))
    return consulta.order_by(Empleado.apellido, Empleado.nombre).all()


def obtener_empleado(db: Session, empleado_id: int) -> Empleado:
    """Summary: Obtiene un empleado por su ID interno."""

    registro = db.query(Empleado).filter(Empleado.id == empleado_id).first()
    if not registro:
        raise PersonalNotFoundError("Empleado no encontrado")
    return registro
