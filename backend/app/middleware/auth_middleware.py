# SUMMARY: Define dependencias FastAPI para validar tokens JWT y restringir endpoints por rol.
from collections.abc import Callable, Generator
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy import select
from sqlalchemy.orm import Session, joinedload

from app.core.security import decodificar_token_acceso
from app.db import Sesion_Local
from app.db.models import Usuario

esquema_bearer = HTTPBearer(auto_error=False)


def obtener_db() -> Generator[Session, None, None]:
    """Summary: Provee una sesión transaccional de SQLAlchemy por petición."""
    db = Sesion_Local()
    try:
        yield db
    finally:
        db.close()


def obtener_usuario_actual(
    credenciales: HTTPAuthorizationCredentials | None = Depends(esquema_bearer),
    db: Session = Depends(obtener_db),
) -> Usuario:
    """Summary: Extrae y valida el JWT del header Authorization y retorna el Usuario ORM."""
    if credenciales is None or credenciales.scheme.lower() != "bearer":
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="No autenticado. Token Bearer requerido.",
            headers={"WWW-Authenticate": "Bearer"},
        )

    payload = decodificar_token_acceso(credenciales.credentials)
    if payload is None or "sub" not in payload:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Token inválido o expirado.",
            headers={"WWW-Authenticate": "Bearer"},
        )

    usuario_id = int(payload["sub"])
    stmt = (
        select(Usuario)
        .options(joinedload(Usuario.rol), joinedload(Usuario.empleado))
        .where(Usuario.id == usuario_id)
    )
    usuario = db.scalar(stmt)

    if usuario is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="El usuario asociado al token ya no existe.",
        )

    return usuario


def requerir_roles(*roles_permitidos: str) -> Callable[[Usuario], Usuario]:
    """Summary: Genera una dependencia que verifica si el rol del usuario está autorizado."""
    def verificador_rol(usuario_actual: Usuario = Depends(obtener_usuario_actual)) -> Usuario:
        if usuario_actual.rol.nombre_rol not in roles_permitidos:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"Acceso denegado. Se requiere uno de estos roles: {', '.join(roles_permitidos)}.",
            )
        return usuario_actual

    return verificador_rol