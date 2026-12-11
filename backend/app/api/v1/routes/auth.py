# SUMMARY: Define los endpoints de inicio de sesión y consulta de perfil autenticado.
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session, joinedload

from app.core.security import crear_token_acceso, verificar_contrasena
from app.db.models import Empleado, Usuario
from app.db.session import get_db
from app.schemas.auth import EmpleadoResumen, LoginRequest, TokenResponse, UsuarioSesionResponse
from app.middleware.auth_middleware import obtener_usuario_actual

Router_Auth = APIRouter(prefix="/auth", tags=["auth"])


def _serializar_usuario(usuario: Usuario) -> UsuarioSesionResponse:
    """Summary: Transforma el modelo ORM Usuario al esquema público de sesión."""

    return UsuarioSesionResponse(
        id=usuario.id,
        rol_id=usuario.rol_id,
        nombre_rol=usuario.rol.nombre_rol,
        empleado=EmpleadoResumen(
            id=usuario.empleado.id,
            nombre=usuario.empleado.nombre,
            apellido=usuario.empleado.apellido,
            cedula=usuario.empleado.cedula,
        ),
    )


@Router_Auth.post("/login", response_model=TokenResponse)
def iniciar_sesion(datos: LoginRequest, db: Session = Depends(get_db)) -> TokenResponse:
    """Summary: Autentica al usuario mediante la cédula y contraseña."""

    stmt = (
        select(Usuario)
        .join(Usuario.empleado)
        .options(joinedload(Usuario.rol), joinedload(Usuario.empleado))
        .where(Empleado.cedula == datos.cedula)
    )
    usuario = db.scalar(stmt)

    if usuario is None or not usuario.empleado.activo:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Cédula o contraseña incorrectos.",
        )

    if not verificar_contrasena(datos.contrasena, usuario.contrasena_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Cédula o contraseña incorrectos.",
        )

    token = crear_token_acceso({
        "sub": str(usuario.id),
        "rol": usuario.rol.nombre_rol,
    })

    return TokenResponse(
        access_token=token,
        usuario=_serializar_usuario(usuario),
    )


@Router_Auth.get("/me", response_model=UsuarioSesionResponse)
def obtener_perfil_actual(
    usuario_actual: Usuario = Depends(obtener_usuario_actual),
) -> UsuarioSesionResponse:
    """Summary: Devuelve los datos vigentes del usuario dueño del token activo."""

    return _serializar_usuario(usuario_actual)