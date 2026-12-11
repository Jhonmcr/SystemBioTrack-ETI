# SUMMARY: Define los esquemas Pydantic de entrada y salida para el módulo de autenticación.
from pydantic import BaseModel, Field, field_validator


class LoginRequest(BaseModel):
    """Summary: Datos requeridos para iniciar sesión con la cédula."""

    cedula: str = Field(..., min_length=1, max_length=20)
    contrasena: str = Field(..., min_length=4)

    @field_validator("cedula")
    @classmethod
    def validar_cedula(cls, value: str) -> str:
        cedula = value.strip()
        if not cedula.isdigit():
            raise ValueError("La cédula debe contener solo dígitos")
        return cedula


class EmpleadoResumen(BaseModel):
    """Summary: Datos básicos del empleado asociado al usuario autenticado."""

    id: int
    nombre: str
    apellido: str
    cedula: str


class UsuarioSesionResponse(BaseModel):
    """Summary: Perfil público del usuario autenticado sin datos personales innecesarios."""

    id: int
    rol_id: int
    nombre_rol: str
    empleado: EmpleadoResumen


class TokenResponse(BaseModel):
    """Summary: Respuesta estándar al autenticarse correctamente."""

    access_token: str
    token_type: str = "bearer"
    usuario: UsuarioSesionResponse