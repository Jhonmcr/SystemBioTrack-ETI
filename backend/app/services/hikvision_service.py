# SUMMARY: Gestiona la comunicación ISAPI con el terminal Hikvision.
"""Cliente HTTP Digest para diagnóstico y sincronización administrativa."""

from dataclasses import dataclass
from xml.sax.saxutils import escape

import requests
from requests.auth import HTTPDigestAuth


class HikvisionConnectionError(RuntimeError):
    """Summary: Representa una falla de red o autenticación con el terminal."""


@dataclass(frozen=True)
class HikvisionInfo:
    """Summary: Resume la respuesta de diagnóstico del terminal."""

    status_code: int
    model: str | None
    serial_number: str | None
    firmware_version: str | None


class HikvisionISAPIClient:
    """Summary: Ejecuta operaciones HTTP Digest ISAPI sin manejar plantillas de huella."""

    def __init__(
        self,
        ip: str,
        port: int,
        username: str,
        password: str,
        timeout: int = 8,
        base_url: str | None = None,
    ) -> None:
        self.base_url = (
            base_url.rstrip("/")
            if base_url
            else (f"http://{ip}:{port}" if port != 80 else f"http://{ip}")
        )
        self.auth = HTTPDigestAuth(username, password)
        self.timeout = timeout

    def device_info(self) -> HikvisionInfo:
        """Summary: Consulta /ISAPI/System/deviceInfo y devuelve datos básicos."""

        try:
            response = requests.get(
                f"{self.base_url}/ISAPI/System/deviceInfo",
                auth=self.auth,
                timeout=self.timeout,
            )
        except requests.RequestException as error:
            raise HikvisionConnectionError(
                f"No se pudo conectar al terminal: {error}"
            ) from error

        if response.status_code == 401:
            raise HikvisionConnectionError("Credenciales ISAPI inválidas")
        if response.status_code != 200:
            raise HikvisionConnectionError(
                f"El terminal respondió con HTTP {response.status_code}"
            )

        import xml.etree.ElementTree as ET

        try:
            root = ET.fromstring(response.text)
        except ET.ParseError:
            return HikvisionInfo(200, None, None, None)

        def find_text(tag_name: str) -> str | None:
            for element in root.iter():
                if element.tag.endswith(tag_name):
                    return element.text
            return None

        return HikvisionInfo(
            status_code=200,
            model=find_text("model"),
            serial_number=find_text("serialNumber"),
            firmware_version=find_text("firmwareVersion"),
        )

    def create_person(
        self,
        employee_no: int,
        name: str,
        active: bool = True,
    ) -> requests.Response:
        """Summary: Crea o sincroniza la identidad administrativa de una persona."""

        employee_name = escape(name.strip())
        status_value = "valid" if active else "invalid"
        payload = (
            '<?xml version="1.0" encoding="UTF-8"?>'
            '<PersonInfo>'
            f'<employeeNo>{employee_no}</employeeNo>'
            f'<name>{employee_name}</name>'
            f'<userType>normal</userType>'
            f'<Valid><beginTime>2000-01-01T00:00:00</beginTime>'
            '<endTime>2037-12-31T23:59:59</endTime></Valid>'
            f'<gender>unknown</gender><status>{status_value}</status>'
            '</PersonInfo>'
        )

        try:
            response = requests.post(
                f"{self.base_url}/ISAPI/AccessControl/UserInfo/SetUp",
                auth=self.auth,
                data=payload.encode("utf-8"),
                headers={"Content-Type": "application/xml"},
                timeout=self.timeout,
            )
        except requests.RequestException as error:
            raise HikvisionConnectionError(
                f"No se pudo sincronizar la persona: {error}"
            ) from error

        if response.status_code not in (200, 201, 202, 204):
            raise HikvisionConnectionError(
                f"Alta ISAPI rechazada con HTTP {response.status_code}: {response.text[:300]}"
            )
        return response

    def delete_person(self, employee_no: int) -> requests.Response:
        """Summary: Solicita la eliminación de una persona por employeeNo."""

        payload = (
            '<?xml version="1.0" encoding="UTF-8"?>'
            '<UserInfoDelete>'
            f'<employeeNoList><employeeNo>{employee_no}</employeeNo></employeeNoList>'
            '</UserInfoDelete>'
        )
        try:
            response = requests.post(
                f"{self.base_url}/ISAPI/AccessControl/UserInfo/Delete",
                auth=self.auth,
                data=payload.encode("utf-8"),
                headers={"Content-Type": "application/xml"},
                timeout=self.timeout,
            )
        except requests.RequestException as error:
            raise HikvisionConnectionError(
                f"No se pudo dar de baja la persona: {error}"
            ) from error

        if response.status_code not in accepted_status_codes:
            raise HikvisionConnectionError(
                f"Baja ISAPI rechazada con HTTP {response.status_code}: {response.text[:300]}"
            )
        return response


accepted_status_codes = {200, 201, 202, 204}
