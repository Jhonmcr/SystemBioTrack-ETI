# SUMMARY: Provee utilidades criptográficas para hash de contraseñas con bcrypt y manejo de tokens JWT.
from datetime import datetime, timedelta, timezone
from typing import Any
import bcrypt
import jwt
from app.core.config import get_settings

settings = get_settings()


def hashear_contrasena(contrasena_plana: str) -> str:
    """Summary: Convierte una contraseña en texto plano en un hash seguro con bcrypt."""
    salt = bcrypt.gensalt()
    return bcrypt.hashpw(contrasena_plana.encode("utf-8"), salt).decode("utf-8")


def verificar_contrasena(contrasena_plana: str, contrasena_hash: str) -> bool:
    """Summary: Compara una contraseña ingresada contra su hash almacenado en la base de datos."""
    try:
        return bcrypt.checkpw(
            contrasena_plana.encode("utf-8"),
            contrasena_hash.encode("utf-8"),
        )
    except ValueError:
        return False


def crear_token_acceso(datos: dict[str, Any]) -> str:
    """Summary: Firma un token JWT con tiempo de expiración."""
    a_codificar = datos.copy()
    expiracion = datetime.now(timezone.utc) + timedelta(minutes=settings.jwt_expire_minutes)
    a_codificar.update({"exp": expiracion})
    return jwt.encode(a_codificar, settings.jwt_secret_key, algorithm=settings.jwt_algorithm)


def decodificar_token_acceso(token: str) -> dict[str, Any] | None:
    """Summary: Valida la firma y vigencia de un JWT y retorna su payload o None si es inválido."""
    try:
        return jwt.decode(token, settings.jwt_secret_key, algorithms=[settings.jwt_algorithm])
    except jwt.PyJWTError:
        return None