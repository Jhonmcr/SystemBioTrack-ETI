# SUMMARY: Define los esquemas Pydantic de entrada y salida para el módulo de autenticación.
from pydantic import BaseModel, Field


class LoginRequest(BaseModel):
    """Summary: Datos requeridos para iniciar sesión."""
    correo: str = Field(..., min_length=5, pattern=r"^[^@\s]+@[^@\s]+\.[^@\s]+$")
    contrasena: str = Field(..., min_length=4)


class EmpleadoResumen(BaseModel):
    """Summary: Datos básicos del empleado asociado al usuario autenticado."""
    id: int
    nombre: str
    apellido: str
    cedula: str


class UsuarioSesionResponse(BaseModel):
    """Summary: Perfil público del usuario en sesión junto con su rol y datos de empleado."""
    id: int
    correo: str
    rol_id: int
    nombre_rol: str
    empleado: EmpleadoResumen


class TokenResponse(BaseModel):
    """Summary: Respuesta estándar al autenticarse correctamente."""
    access_token: str
    token_type: str = "bearer"
    usuario: UsuarioSesionResponse