# SUMMARY: Inicializa la aplicación FastAPI, registra routers y centraliza el punto de entrada del backend modular.
"""Summary: Configura la aplicación FastAPI y registra los routers de la API v1."""

from fastapi import FastAPI  # Importa FastAPI para crear la instancia principal de la API.
from fastapi.middleware.cors import CORSMiddleware  # Habilita llamadas del frontend local a la API.
from app.api.v1.routes import (
    Router_Asistencia,
    Router_Ausencias,
    Router_Auth,
    Router_Hikvision,
    Router_Personal,
    Router_Usuarios,
)  # Importa los routers de cada dominio funcional.
from app.db.session import Sesion_Local, create_db_and_tables
from app.db.seed import inicializar_catalogos

app = FastAPI(title="SystemBioTrack ETI API", version="1.0.0", description="Backend modular para asistencia escolar y biometría.")  # Crea la instancia principal de FastAPI con metadata del proyecto.

# Se admite el origen local de Vite por nombre de host y por dirección IP.
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_methods=["GET", "POST", "PATCH", "DELETE"],
    allow_headers=["Authorization", "Content-Type"],
)

app.include_router(Router_Asistencia, prefix="/api/v1", tags=["attendance"])  # Registra los endpoints de consulta de asistencia bajo la versión v1.
app.include_router(Router_Ausencias, prefix="/api/v1", tags=["absences"])  # Registra los endpoints de permisos y justificativos bajo la versión v1.
app.include_router(Router_Usuarios, prefix="/api/v1", tags=["users"])  # Registra los endpoints de gestión local de usuarios bajo la versión v1.
app.include_router(Router_Auth, prefix="/api/v1", tags=["auth"])  # Registra los endpoints de autenticación bajo la versión v1.
app.include_router(Router_Personal, prefix="/api/v1", tags=["personal"])  # Registra los endpoints de gestión de personal bajo la versión v1.
app.include_router(Router_Hikvision, prefix="/api/v1", tags=["hikvision"])  # Registra el webhook de eventos biométricos bajo la versión v1.


@app.on_event("startup")
def inicializar_base() -> None:
    """Summary: Crea tablas y datos institucionales si aún no existen."""

    create_db_and_tables()
    db = Sesion_Local()
    try:
        inicializar_catalogos(db)
    finally:
        db.close()


@app.get("/health")  # Define endpoint de salud para verificar que la app responde correctamente.
def health_check() -> dict[str, str]:  # Retorna estado básico del servicio para monitoreo.
    """Summary: Devuelve el estado básico de salud del servicio."""
    return {"status": "ok", "service": "systembiotrack-api"}  # Devuelve un payload minimalista para validación operativa.