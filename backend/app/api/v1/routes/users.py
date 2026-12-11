# SUMMARY: Define los endpoints REST para registrar y gestionar usuarios locales del sistema escolar.
from __future__ import annotations  # Permite utilizar tipado moderno y tipos complejos en la API.
from fastapi import APIRouter, Depends, HTTPException, status  # Importa componentes de FastAPI para manejo de errores y status HTTP.
from sqlalchemy.orm import Session, joinedload  # Importa Session para acceder a la base de datos y joinedload para cargar relaciones.
from app.core.security import hashear_contrasena  # Importa función para hashear contraseñas.
from app.db.models import Empleado, Rol, Usuario  # Importa los modelos de base de datos.
from app.db.session import get_db  # Importa la dependencia de base de datos del proyecto.
from app.middleware.auth_middleware import requerir_roles  # Importa dependencia para requerir roles de usuario.
from app.schemas.user import RoleRead, UserCreate, UserRead  # Importa los esquemas Pydantic de entrada y salida del usuario.

Router_Usuarios = APIRouter()  # Crea el router del dominio de usuarios.


def _serializar_usuario(usuario: Usuario) -> UserRead:
    """Serializa un objeto Usuario a UserRead."""
    return UserRead(
        id=usuario.id,
        empleado_id=usuario.empleado_id,
        rol_id=usuario.rol_id,
        cedula=usuario.empleado.cedula,
        nombre=usuario.empleado.nombre,
        apellido=usuario.empleado.apellido,
        nombre_rol=usuario.rol.nombre_rol,
        activo=usuario.empleado.activo,
    )


@Router_Usuarios.get("/users", response_model=list[UserRead])
def listar_usuarios(
    db: Session = Depends(get_db),
    usuario=Depends(requerir_roles("Superadmin", "Administrador")),
) -> list[UserRead]:
    """Lista todos los usuarios del sistema."""
    registros = db.query(Usuario).options(joinedload(Usuario.empleado), joinedload(Usuario.rol)).order_by(Usuario.id).all()
    return [_serializar_usuario(registro) for registro in registros]


@Router_Usuarios.get("/roles", response_model=list[RoleRead])
def listar_roles(
    db: Session = Depends(get_db),
    usuario=Depends(requerir_roles("Superadmin", "Administrador")),
) -> list[RoleRead]:
    """Lista todos los roles disponibles en el sistema."""
    return [RoleRead.model_validate(rol) for rol in db.query(Rol).order_by(Rol.nombre_rol).all()]


@Router_Usuarios.post("/users", response_model=UserRead, status_code=status.HTTP_201_CREATED)
def crear_usuario(
    datos: UserCreate,
    db: Session = Depends(get_db),
    usuario=Depends(requerir_roles("Superadmin", "Administrador")),
) -> UserRead:
    """Crea un nuevo usuario en el sistema."""
    empleado = db.query(Empleado).filter(Empleado.cedula == datos.cedula).first()
    if empleado is None:
        raise HTTPException(status_code=404, detail="No existe un empleado con esa cédula")
    if not empleado.activo:
        raise HTTPException(status_code=422, detail="El empleado está inactivo")
    if db.query(Usuario).filter(Usuario.empleado_id == empleado.id).first():
        raise HTTPException(status_code=422, detail="El empleado ya tiene una cuenta")

    rol = db.query(Rol).filter(Rol.id == datos.rol_id).first()
    if rol is None:
        raise HTTPException(status_code=404, detail="Rol no encontrado")

    registro = Usuario(
        empleado_id=empleado.id,
        contrasena_hash=hashear_contrasena(datos.contrasena),
        rol_id=rol.id,
    )
    db.add(registro)
    db.commit()
    db.refresh(registro)
    registro.empleado = empleado
    registro.rol = rol
    return _serializar_usuario(registro)
