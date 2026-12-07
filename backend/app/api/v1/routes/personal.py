# SUMMARY: Expone los endpoints REST del módulo de personal y horarios.
"""Rutas HTTP para empleados, cargos y horarios."""

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.db.session import get_db
from app.schemas.personal import (
    CargoCreate,
    CargoRead,
    CargoUpdate,
    EmpleadoCreate,
    EmpleadoRead,
    EmpleadoUpdate,
    HikvisionDeviceRead,
    HikvisionSyncRead,
    HorarioCreate,
    HorarioRead,
    HorarioUpdate,
)
from app.services.hikvision_service import HikvisionConnectionError, HikvisionISAPIClient
from app.services.personal_service import (
    PersonalNotFoundError,
    PersonalValidationError,
    actualizar_cargo,
    actualizar_empleado,
    actualizar_horario,
    crear_cargo,
    crear_empleado,
    crear_horario,
    listar_cargos,
    listar_empleados,
    listar_horarios,
    obtener_empleado,
)
from app.middleware.auth_middleware import requerir_roles

Router_Personal = APIRouter()


@Router_Personal.get("/cargos", response_model=list[CargoRead])
def Obtener_Cargos(
    Db_Sesion: Session = Depends(get_db),
    usuario=Depends(requerir_roles("Superadmin", "Administrador")),
) -> list[CargoRead]:
    """Summary: Lista cargos institucionales."""

    return [CargoRead.model_validate(item) for item in listar_cargos(Db_Sesion)]


@Router_Personal.post("/cargos", response_model=CargoRead, status_code=status.HTTP_201_CREATED)
def Crear_Cargo(
    datos: CargoCreate,
    Db_Sesion: Session = Depends(get_db),
    usuario=Depends(requerir_roles("Superadmin", "Administrador")),
) -> CargoRead:
    """Summary: Crea Administrativo o Docente."""

    try:
        return CargoRead.model_validate(crear_cargo(Db_Sesion, datos.nombre_cargo))
    except PersonalValidationError as error:
        raise HTTPException(status_code=422, detail=str(error)) from error


@Router_Personal.patch("/cargos/{cargo_id}", response_model=CargoRead)
def Actualizar_Cargo(
    cargo_id: int,
    datos: CargoUpdate,
    Db_Sesion: Session = Depends(get_db),
    usuario=Depends(requerir_roles("Superadmin", "Administrador")),
) -> CargoRead:
    """Summary: Actualiza parcialmente un cargo."""

    if datos.nombre_cargo is None:
        raise HTTPException(status_code=422, detail="Debe indicar nombre_cargo")
    try:
        return CargoRead.model_validate(actualizar_cargo(Db_Sesion, cargo_id, datos.nombre_cargo))
    except PersonalNotFoundError as error:
        raise HTTPException(status_code=404, detail=str(error)) from error
    except PersonalValidationError as error:
        raise HTTPException(status_code=422, detail=str(error)) from error


@Router_Personal.get("/horarios", response_model=list[HorarioRead])
def Obtener_Horarios(
    Db_Sesion: Session = Depends(get_db),
    usuario=Depends(requerir_roles("Superadmin", "Administrador")),
) -> list[HorarioRead]:
    """Summary: Lista horarios laborales."""

    return [HorarioRead.model_validate(item) for item in listar_horarios(Db_Sesion)]


@Router_Personal.post("/horarios", response_model=HorarioRead, status_code=status.HTTP_201_CREATED)
def Crear_Horario(
    datos: HorarioCreate,
    Db_Sesion: Session = Depends(get_db),
    usuario=Depends(requerir_roles("Superadmin", "Administrador")),
) -> HorarioRead:
    """Summary: Crea un horario y su tolerancia."""

    try:
        return HorarioRead.model_validate(crear_horario(Db_Sesion, datos))
    except PersonalValidationError as error:
        raise HTTPException(status_code=422, detail=str(error)) from error


@Router_Personal.patch("/horarios/{horario_id}", response_model=HorarioRead)
def Actualizar_Horario(
    horario_id: int,
    datos: HorarioUpdate,
    Db_Sesion: Session = Depends(get_db),
    usuario=Depends(requerir_roles("Superadmin", "Administrador")),
) -> HorarioRead:
    """Summary: Actualiza parcialmente un horario."""

    try:
        return HorarioRead.model_validate(actualizar_horario(Db_Sesion, horario_id, datos))
    except PersonalNotFoundError as error:
        raise HTTPException(status_code=404, detail=str(error)) from error
    except PersonalValidationError as error:
        raise HTTPException(status_code=422, detail=str(error)) from error


@Router_Personal.get("/empleados", response_model=list[EmpleadoRead])
def Obtener_Empleados(
    solo_activos: bool = Query(default=False),
    Db_Sesion: Session = Depends(get_db),
    usuario=Depends(requerir_roles("Superadmin", "Administrador")),
) -> list[EmpleadoRead]:
    """Summary: Lista empleados con opción de excluir bajas."""

    return [EmpleadoRead.model_validate(item) for item in listar_empleados(Db_Sesion, solo_activos)]


@Router_Personal.get("/empleados/{empleado_id}", response_model=EmpleadoRead)
def Obtener_Empleado(
    empleado_id: int,
    Db_Sesion: Session = Depends(get_db),
    usuario=Depends(requerir_roles("Superadmin", "Administrador")),
) -> EmpleadoRead:
    """Summary: Consulta un empleado por identificador interno."""

    try:
        return EmpleadoRead.model_validate(obtener_empleado(Db_Sesion, empleado_id))
    except PersonalNotFoundError as error:
        raise HTTPException(status_code=404, detail=str(error)) from error


@Router_Personal.post("/empleados", response_model=EmpleadoRead, status_code=status.HTTP_201_CREATED)
def Crear_Empleado(
    datos: EmpleadoCreate,
    Db_Sesion: Session = Depends(get_db),
    usuario=Depends(requerir_roles("Superadmin", "Administrador")),
) -> EmpleadoRead:
    """Summary: Crea empleado y deriva el ID biométrico desde la cédula."""

    try:
        return EmpleadoRead.model_validate(crear_empleado(Db_Sesion, datos))
    except PersonalValidationError as error:
        raise HTTPException(status_code=422, detail=str(error)) from error


@Router_Personal.patch("/empleados/{empleado_id}", response_model=EmpleadoRead)
def Actualizar_Empleado(
    empleado_id: int,
    datos: EmpleadoUpdate,
    Db_Sesion: Session = Depends(get_db),
    usuario=Depends(requerir_roles("Superadmin", "Administrador")),
) -> EmpleadoRead:
    """Summary: Actualiza datos administrativos sin permitir cambiar la cédula."""

    try:
        return EmpleadoRead.model_validate(actualizar_empleado(Db_Sesion, empleado_id, datos))
    except PersonalNotFoundError as error:
        raise HTTPException(status_code=404, detail=str(error)) from error
    except PersonalValidationError as error:
        raise HTTPException(status_code=422, detail=str(error)) from error


def _crear_cliente_hikvision() -> HikvisionISAPIClient:
    """Summary: Construye el cliente ISAPI según el modo configurado."""

    configuracion = get_settings()
    modo = configuracion.hikvision_mode.strip().lower()
    if modo not in {"mock", "real"}:
        raise HikvisionConnectionError(
            "HIKVISION_MODE debe ser 'mock' o 'real'"
        )

    base_url = configuracion.hikvision_mock_url if modo == "mock" else None
    return HikvisionISAPIClient(
        ip=configuracion.biometric_ip,
        port=configuracion.biometric_port,
        username=configuracion.biometric_user,
        password=configuracion.biometric_pass,
        timeout=configuracion.biometric_timeout,
        base_url=base_url,
    )


@Router_Personal.get("/biometric/device-info", response_model=HikvisionDeviceRead)
def Obtener_Info_Biometrico(
    usuario=Depends(requerir_roles("Superadmin", "Administrador")),
) -> HikvisionDeviceRead:
    """Summary: Verifica conectividad y obtiene datos técnicos del terminal."""

    try:
        informacion = _crear_cliente_hikvision().device_info()
        return HikvisionDeviceRead(
            status_code=informacion.status_code,
            model=informacion.model,
            serial_number=informacion.serial_number,
            firmware_version=informacion.firmware_version,
        )
    except HikvisionConnectionError as error:
        raise HTTPException(status_code=502, detail=str(error)) from error


@Router_Personal.post("/empleados/{empleado_id}/biometric-sync", response_model=HikvisionSyncRead)
def Sincronizar_Empleado_Biometrico(
    empleado_id: int,
    Db_Sesion: Session = Depends(get_db),
    usuario=Depends(requerir_roles("Superadmin", "Administrador")),
) -> HikvisionSyncRead:
    """Summary: Sincroniza una identidad administrativa con el terminal."""

    try:
        empleado = obtener_empleado(Db_Sesion, empleado_id)
        if empleado.id_empleado_biometrico is None:
            raise HTTPException(
                status_code=422,
                detail="El empleado no tiene identificador biométrico",
            )
        respuesta = _crear_cliente_hikvision().create_person(
            employee_no=empleado.id_empleado_biometrico,
            name=f"{empleado.nombre} {empleado.apellido}",
            active=empleado.activo,
        )
        return HikvisionSyncRead(
            empleado_id=empleado.id,
            employee_no=empleado.id_empleado_biometrico,
            nombre=f"{empleado.nombre} {empleado.apellido}",
            activo=empleado.activo,
            http_status=respuesta.status_code,
        )
    except PersonalNotFoundError as error:
        raise HTTPException(status_code=404, detail=str(error)) from error
    except HikvisionConnectionError as error:
        raise HTTPException(status_code=502, detail=str(error)) from error


@Router_Personal.delete("/empleados/{empleado_id}/biometric-person")
def Eliminar_Persona_Biometrica(
    empleado_id: int,
    Db_Sesion: Session = Depends(get_db),
    usuario=Depends(requerir_roles("Superadmin", "Administrador")),
) -> dict[str, int | str]:
    """Summary: Elimina explícitamente una persona del terminal por employeeNo."""

    try:
        empleado = obtener_empleado(Db_Sesion, empleado_id)
        if empleado.id_empleado_biometrico is None:
            raise HTTPException(
                status_code=422,
                detail="El empleado no tiene identificador biométrico",
            )
        respuesta = _crear_cliente_hikvision().delete_person(
            empleado.id_empleado_biometrico
        )
        empleado.activo = False
        Db_Sesion.commit()
        return {
            "empleado_id": empleado.id,
            "employee_no": empleado.id_empleado_biometrico,
            "http_status": respuesta.status_code,
            "activo": "false",
        }
    except PersonalNotFoundError as error:
        raise HTTPException(status_code=404, detail=str(error)) from error
    except HikvisionConnectionError as error:
        raise HTTPException(status_code=502, detail=str(error)) from error
