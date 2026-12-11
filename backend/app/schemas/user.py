# SUMMARY: Esquemas para crear y consultar usuarios vinculados a empleados por cédula.
"""Esquemas Pydantic para usuarios vinculados al personal institucional."""

from pydantic import BaseModel, ConfigDict, Field, field_validator


class UserCreate(BaseModel):
    """Summary: Crea una cuenta usando la cédula del empleado."""

    cedula: str = Field(..., min_length=1, max_length=20)
    contrasena: str = Field(..., min_length=4, max_length=128)
    rol_id: int = Field(..., gt=0)

    @field_validator("cedula")
    @classmethod
    def validar_cedula(cls, value: str) -> str:
        cedula = value.strip()
        if not cedula.isdigit():
            raise ValueError("La cédula debe contener solamente dígitos")
        return cedula


class UserRead(BaseModel):
    """Summary: Expone la cuenta sin mostrar la contraseña."""

    model_config = ConfigDict(from_attributes=True)

    id: int
    empleado_id: int
    rol_id: int
    cedula: str
    nombre: str
    apellido: str
    nombre_rol: str
    activo: bool


class RoleRead(BaseModel):
    """Summary: Representa un rol disponible para asignar usuarios."""

    model_config = ConfigDict(from_attributes=True)

    id: int
    nombre_rol: str
