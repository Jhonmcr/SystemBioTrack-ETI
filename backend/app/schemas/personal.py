# SUMMARY: Define los contratos Pydantic del módulo de personal y horarios.
"""Esquemas de entrada y salida para empleados, cargos y horarios."""

from datetime import time

from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator


class CargoRead(BaseModel):
    """Summary: Representa un cargo institucional."""

    model_config = ConfigDict(from_attributes=True)

    id: int
    nombre_cargo: str


class CargoCreate(BaseModel):
    """Summary: Valida los datos necesarios para crear un cargo."""

    nombre_cargo: str = Field(..., min_length=1, max_length=100)


class CargoUpdate(BaseModel):
    """Summary: Permite actualizar parcialmente el nombre de un cargo."""

    nombre_cargo: str | None = Field(default=None, min_length=1, max_length=100)


class HorarioRead(BaseModel):
    """Summary: Representa un horario de trabajo."""

    model_config = ConfigDict(from_attributes=True)

    id: int
    nombre_horario: str
    hora_entrada_teorica: time
    hora_salida_teorica: time
    minutos_tolerancia: int


class HorarioCreate(BaseModel):
    """Summary: Valida la creación de un horario laboral."""

    nombre_horario: str = Field(..., min_length=1, max_length=100)
    hora_entrada_teorica: time
    hora_salida_teorica: time
    minutos_tolerancia: int = Field(default=15, ge=0, le=120)

    @model_validator(mode="after")
    def validar_rango_horario(self) -> "HorarioCreate":
        """Summary: Exige una salida posterior a la entrada."""

        if self.hora_salida_teorica <= self.hora_entrada_teorica:
            raise ValueError("hora_salida_teorica debe ser posterior a hora_entrada_teorica")
        return self


class HorarioUpdate(BaseModel):
    """Summary: Permite actualizar parcialmente un horario laboral."""

    nombre_horario: str | None = Field(default=None, min_length=1, max_length=100)
    hora_entrada_teorica: time | None = None
    hora_salida_teorica: time | None = None
    minutos_tolerancia: int | None = Field(default=None, ge=0, le=120)


class EmployeeScheduleRead(BaseModel):
    """Summary: Expone el horario resumido asignado a un empleado."""

    model_config = ConfigDict(from_attributes=True)

    id: int
    nombre_horario: str
    hora_entrada_teorica: time
    hora_salida_teorica: time
    minutos_tolerancia: int


class EmployeeCargoRead(BaseModel):
    """Summary: Expone el cargo resumido asignado a un empleado."""

    model_config = ConfigDict(from_attributes=True)

    id: int
    nombre_cargo: str


class EmpleadoCreate(BaseModel):
    """Summary: Valida los datos administrativos para crear un empleado."""

    nombre: str = Field(..., min_length=1, max_length=100)
    apellido: str = Field(..., min_length=1, max_length=100)
    cedula: str = Field(..., min_length=1, max_length=20)
    cargo_id: int = Field(..., gt=0)
    horario_id: int = Field(..., gt=0)
    id_empleado_biometrico: int | None = Field(default=None, gt=0)

    @field_validator("cedula")
    @classmethod
    def validar_cedula(cls, value: str) -> str:
        """Summary: Exige una cédula compuesta únicamente por dígitos."""

        cedula = value.strip()
        if not cedula.isdigit():
            raise ValueError("cedula debe contener solamente dígitos")
        return cedula


class EmpleadoUpdate(BaseModel):
    """Summary: Permite actualizar parcialmente un empleado."""

    nombre: str | None = Field(default=None, min_length=1, max_length=100)
    apellido: str | None = Field(default=None, min_length=1, max_length=100)
    cedula: str | None = Field(default=None, min_length=1, max_length=20)
    cargo_id: int | None = Field(default=None, gt=0)
    horario_id: int | None = Field(default=None, gt=0)
    id_empleado_biometrico: int | None = Field(default=None, gt=0)
    activo: bool | None = None

    @field_validator("cedula")
    @classmethod
    def validar_cedula(cls, value: str | None) -> str | None:
        """Summary: Revalida el formato cuando se modifica la cédula."""

        if value is None:
            return value
        cedula = value.strip()
        if not cedula.isdigit():
            raise ValueError("cedula debe contener solamente dígitos")
        return cedula


class EmpleadoRead(BaseModel):
    """Summary: Expone un empleado con su cargo y horario."""

    model_config = ConfigDict(from_attributes=True)

    id: int
    nombre: str
    apellido: str
    cedula: str
    id_empleado_biometrico: int | None
    cargo_id: int
    horario_id: int
    activo: bool
    cargo: EmployeeCargoRead
    horario: EmployeeScheduleRead


class HikvisionDeviceRead(BaseModel):
    """Summary: Expone el resultado de diagnóstico del terminal ISAPI."""

    status_code: int
    model: str | None = None
    serial_number: str | None = None
    firmware_version: str | None = None


class HikvisionSyncRead(BaseModel):
    """Summary: Expone el resultado de sincronización administrativa."""

    empleado_id: int
    employee_no: int
    nombre: str
    activo: bool
    http_status: int
