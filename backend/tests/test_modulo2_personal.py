# SUMMARY: Valida los CRUD del módulo de personal y horarios.
"""Suite de integración del Módulo 2 con SQLite."""

from collections.abc import Iterator
from datetime import time
from types import SimpleNamespace

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import Session, sessionmaker
from sqlalchemy.pool import StaticPool

from app.db.base import Base
from app.db.models import Cargo, Empleado, Horario, Rol, Usuario
from app.db.session import get_db
from app.main import app as App_Principal
from app.middleware.auth_middleware import obtener_usuario_actual


@pytest.fixture
def Db_Sesion() -> Iterator[Session]:
    """Summary: Crea una base SQLite aislada para cada prueba."""

    motor = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    Base.metadata.create_all(bind=motor)
    fabrica = sessionmaker(autocommit=False, autoflush=False, bind=motor)
    sesion = fabrica()
    sesion.add_all([
        Rol(id=1, nombre_rol="Superadmin"),
        Rol(id=2, nombre_rol="Administrador"),
        Cargo(id=1, nombre_cargo="Administrativo"),
        Cargo(id=2, nombre_cargo="Docente"),
        Horario(id=1, nombre_horario="Mañana", hora_entrada_teorica=time(7), hora_salida_teorica=time(12), minutos_tolerancia=15),
        Horario(id=2, nombre_horario="Tarde", hora_entrada_teorica=time(13), hora_salida_teorica=time(17), minutos_tolerancia=15),
    ])
    sesion.commit()
    try:
        yield sesion
    finally:
        sesion.close()
        motor.dispose()


@pytest.fixture
def Cliente_Test(Db_Sesion: Session) -> Iterator[TestClient]:
    """Summary: Conecta el TestClient a la sesión SQLite aislada."""

    def proveer_sesion() -> Iterator[Session]:
        yield Db_Sesion

    def proveer_usuario_actual():
        return SimpleNamespace(rol=SimpleNamespace(nombre_rol="Administrador"))

    App_Principal.dependency_overrides[get_db] = proveer_sesion
    App_Principal.dependency_overrides[obtener_usuario_actual] = proveer_usuario_actual
    cliente = TestClient(App_Principal)
    try:
        yield cliente
    finally:
        cliente.close()
        App_Principal.dependency_overrides.pop(get_db, None)
        App_Principal.dependency_overrides.pop(obtener_usuario_actual, None)


def test_crud_empleado_deriva_identificador_desde_cedula(Cliente_Test: TestClient) -> None:
    """Summary: Crea un empleado y deriva su identificador biométrico."""

    respuesta = Cliente_Test.post("/api/v1/empleados", json={
        "nombre": "Ana",
        "apellido": "Perez",
        "cedula": "12345678",
        "cargo_id": 1,
        "horario_id": 1,
    })
    assert respuesta.status_code == 201
    assert respuesta.json()["cedula"] == "12345678"
    assert respuesta.json()["id_empleado_biometrico"] == 12345678


def test_cedula_no_numerica_es_rechazada(Cliente_Test: TestClient) -> None:
    """Summary: Impide prefijos o caracteres no numéricos en la cédula."""

    respuesta = Cliente_Test.post("/api/v1/empleados", json={
        "nombre": "Luis",
        "apellido": "Perez",
        "cedula": "V-12345678",
        "cargo_id": 1,
        "horario_id": 1,
    })
    assert respuesta.status_code == 422


def test_baja_logica_conserva_empleado(Cliente_Test: TestClient, Db_Sesion: Session) -> None:
    """Summary: Aplica baja lógica sin eliminar el empleado ni su historial."""

    crear = Cliente_Test.post("/api/v1/empleados", json={
        "nombre": "Carla",
        "apellido": "Suarez",
        "cedula": "98765432",
        "cargo_id": 2,
        "horario_id": 2,
    })
    empleado_id = crear.json()["id"]

    baja = Cliente_Test.patch(f"/api/v1/empleados/{empleado_id}", json={"activo": False})
    assert baja.status_code == 200
    assert baja.json()["activo"] is False
    assert Db_Sesion.query(Empleado).filter(Empleado.id == empleado_id).count() == 1


def test_crud_cargos_limita_catalogo(Cliente_Test: TestClient) -> None:
    """Summary: Permite Administrativo y Docente, pero rechaza otros cargos."""

    crear_existente = Cliente_Test.post("/api/v1/cargos", json={"nombre_cargo": "Docente"})
    assert crear_existente.status_code == 422

    crear_invalido = Cliente_Test.post("/api/v1/cargos", json={"nombre_cargo": "Obrero"})
    assert crear_invalido.status_code == 422


def test_crud_horarios_aplica_tolerancia(Cliente_Test: TestClient) -> None:
    """Summary: Crea un horario con tolerancia configurable de quince minutos."""

    respuesta = Cliente_Test.post("/api/v1/horarios", json={
        "nombre_horario": "Mixto",
        "hora_entrada_teorica": "08:00:00",
        "hora_salida_teorica": "16:00:00",
        "minutos_tolerancia": 15,
    })
    assert respuesta.status_code == 201
    assert respuesta.json()["minutos_tolerancia"] == 15


def test_cliente_isapi_lee_device_info(monkeypatch: pytest.MonkeyPatch) -> None:
    """Summary: Comprueba el análisis XML de deviceInfo sin acceder al hardware."""

    from app.services.hikvision_service import HikvisionISAPIClient

    class RespuestaMock:
        status_code = 200
        text = """<DeviceInfo><model>DS-K1T344MBFWX-E1</model><serialNumber>GF9798887</serialNumber><firmwareVersion>V1.0</firmwareVersion></DeviceInfo>"""

    monkeypatch.setattr("requests.get", lambda *args, **kwargs: RespuestaMock())
    cliente = HikvisionISAPIClient("192.168.1.100", 80, "admin", "secreto")
    info = cliente.device_info()

    assert info.model == "DS-K1T344MBFWX-E1"
    assert info.serial_number == "GF9798887"


def test_cliente_isapi_rechaza_credenciales(monkeypatch: pytest.MonkeyPatch) -> None:
    """Summary: Convierte HTTP 401 en un error específico de la integración."""

    from app.services.hikvision_service import (
        HikvisionConnectionError,
        HikvisionISAPIClient,
    )

    class RespuestaMock:
        status_code = 401
        text = "Unauthorized"

    monkeypatch.setattr("requests.get", lambda *args, **kwargs: RespuestaMock())
    cliente = HikvisionISAPIClient("192.168.1.100", 80, "admin", "incorrecta")

    with pytest.raises(HikvisionConnectionError, match="Credenciales ISAPI"):
        cliente.device_info()


def test_usuario_autenticado_como_administrador(Cliente_Test: TestClient) -> None:
    """Summary: Confirma que un Administrador puede consultar empleados."""

    respuesta = Cliente_Test.get("/api/v1/empleados")
    assert respuesta.status_code == 200


def test_cedula_duplicada_es_rechazada(Cliente_Test: TestClient) -> None:
    """Summary: Impide registrar dos empleados con la misma cédula."""

    payload = {
        "nombre": "Ana",
        "apellido": "Perez",
        "cedula": "12345678",
        "cargo_id": 1,
        "horario_id": 1,
    }
    primera = Cliente_Test.post("/api/v1/empleados", json=payload)
    segunda = Cliente_Test.post("/api/v1/empleados", json=payload)

    assert primera.status_code == 201
    assert segunda.status_code == 422


def test_actualizacion_rechaza_cedula(Cliente_Test: TestClient) -> None:
    """Summary: Impide modificar la cédula única de un empleado."""

    crear = Cliente_Test.post("/api/v1/empleados", json={
        "nombre": "Luis",
        "apellido": "Mora",
        "cedula": "11111111",
        "cargo_id": 1,
        "horario_id": 1,
    })
    empleado_id = crear.json()["id"]

    respuesta = Cliente_Test.patch(
        f"/api/v1/empleados/{empleado_id}",
        json={"cedula": "22222222"},
    )
    assert respuesta.status_code == 422


def test_actualizar_horario_con_rango_invalido(Cliente_Test: TestClient) -> None:
    """Summary: Impide que la salida sea anterior o igual a la entrada."""

    crear = Cliente_Test.post("/api/v1/horarios", json={
        "nombre_horario": "Noche",
        "hora_entrada_teorica": "18:00:00",
        "hora_salida_teorica": "22:00:00",
        "minutos_tolerancia": 10,
    })
    horario_id = crear.json()["id"]

    respuesta = Cliente_Test.patch(
        f"/api/v1/horarios/{horario_id}",
        json={"hora_entrada_teorica": "23:00:00"},
    )
    assert respuesta.status_code == 422


def test_crear_usuario_por_cedula_e_iniciar_sesion(Cliente_Test: TestClient) -> None:
    """Summary: Crea una cuenta vinculada a la cédula y autentica sin correo."""

    empleado = Cliente_Test.post("/api/v1/empleados", json={
        "nombre": "María",
        "apellido": "González",
        "cedula": "24681357",
        "cargo_id": 1,
        "horario_id": 1,
    })
    assert empleado.status_code == 201

    usuario = Cliente_Test.post("/api/v1/users", json={
        "cedula": "24681357",
        "contrasena": "Clave123",
        "rol_id": 1,
    })
    assert usuario.status_code == 201
    assert usuario.json()["cedula"] == "24681357"
    assert "correo" not in usuario.json()

    login = Cliente_Test.post("/api/v1/auth/login", json={
        "cedula": "24681357",
        "contrasena": "Clave123",
    })
    assert login.status_code == 200
    assert login.json()["usuario"]["empleado"]["cedula"] == "24681357"
    assert "correo" not in login.json()["usuario"]
