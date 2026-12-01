# SUMMARY: Simula endpoints ISAPI de un dispositivo Hikvision para pruebas locales de integración.
"""
=============================================================================
SUMMARY DEL MÓDULO
-----------------------------------------------------------------------------
Proyecto: Sistema de Control de Asistencia Biométrico (SystemBioTrack-ETI)
Módulo: Módulo 3 - Motor Biométrico y Asistencia (Core)
Responsables: Pablo 
Archivo: mock_device.py
Descripción: Emulador en software del terminal biométrico Hikvision DS-K1A8503MF-B.
             Expone los endpoints del protocolo ISAPI (XML y JSON) para permitir
             el desarrollo y pruebas de integración sin requerir el hardware físico.
=============================================================================
"""

import uvicorn
from fastapi import FastAPI, Response, Request, HTTPException
from datetime import datetime
import xml.etree.ElementTree as ET

# Instancia principal del servidor simulador
App_Servidor = FastAPI(
    title="Simulador Hikvision DS-K1T344MBFWX-E1",
    description="Servidor Mock de ISAPI para pruebas del Módulo 3",
    version="1.0.0"
)

# Estructura XML devuelta por el terminal físico ante consultas de información de hardware
Xml_Informacion_Dispositivo = """<?xml version="1.0" encoding="UTF-8"?>
<DeviceInfo version="2.0" xmlns="http://www.isapi.org/ver20/XMLSchema">
    <deviceName>Terminal_Entrada_Principal</deviceName>
    <deviceID>DS-K1T344MBFWX-E1</deviceID>
    <model>DS-K1T344MBFWX-E1</model>
    <serialNumber>GF9798887</serialNumber>
    <macAddress>44:19:b6:aa:bb:cc</macAddress>
    <firmwareVersion>V1.3.4</firmwareVersion>
    <supportAttendanceStatus>true</supportAttendanceStatus>
</DeviceInfo>
"""

# Almacenamiento en memoria de personas
Personas_Mock: dict[int, dict[str, str | int | bool]] = {}

@App_Servidor.get("/ISAPI/System/deviceInfo")
def Obtener_Info_Dispositivo():
    """
    Endpoint simulado que devuelve la ficha técnica del captahuellas.
    Retorna:
        Response: Documento XML con cabeceras de texto plano application/xml.
    """
    # Retorna la carga estática XML emulando la respuesta ISAPI
    return Response(content=Xml_Informacion_Dispositivo, media_type="application/xml")


@App_Servidor.post("/ISAPI/AccessControl/AcsEvent")
def Consultar_Eventos_Acs():
    """
    Endpoint simulado para la descarga de marcajes offline retenidos en memoria.
    Retorna:
        dict: Estructura JSON con el historial de eventos autenticados.
    """
    # Construcción de la estructura de eventos en memoria no volátil
    Respuesta_Eventos = {
        "AcsEventSearchResult": {
            "numOfMatches": 2,
            "totalMatches": 2,
            "MatchList": [
                {
                    "major": 5,                                # 5: Evento de control de acceso
                    "minor": 75,                               # 75: Verificación de huella aprobada
                    "time": datetime.now().isoformat(),        # Estampa de tiempo del marcaje
                    "employeeNoString": "V-20123456",          # Cédula/Identificador de empleado
                    "attendanceStatus": "checkIn"              # Estado de entrada
                },
                {
                    "major": 5,
                    "minor": 75,
                    "time": datetime.now().isoformat(),
                    "employeeNoString": "V-18999888",
                    "attendanceStatus": "checkIn"
                }
            ]
        }
    }
    return Respuesta_Eventos


@App_Servidor.post("/ISAPI/AccessControl/UserInfo/SetUp")
async def Configurar_Persona_Mock(request: Request):
    """Summary: Simula alta o actualización administrativa de una persona."""

    texto_xml = await request.body()
    try:
        raiz = ET.fromstring(texto_xml)
        numero = int(raiz.findtext("employeeNo") or "0")
        nombre = raiz.findtext("name") or ""
        estado = raiz.findtext("status") or "valid"
    except (ET.ParseError, ValueError):
        raise HTTPException(status_code=400, detail="Payload XML inválido")

    if numero <= 0:
        raise HTTPException(status_code=400, detail="employeeNo inválido")

    Personas_Mock[numero] = {
        "employeeNo": numero,
        "name": nombre,
        "status": estado,
        "fingerprintConfigured": False,
    }
    return Response(status_code=200, media_type="application/xml", content='<ResponseStatus version="2.0"><statusCode>1</statusCode><statusString>OK</statusString></ResponseStatus>')


@App_Servidor.post("/ISAPI/AccessControl/UserInfo/Delete")
async def Eliminar_Persona_Mock(request: Request):
    """Summary: Simula eliminación de una persona por employeeNo."""

    texto_xml = await request.body()
    try:
        raiz = ET.fromstring(texto_xml)
        numeros = [int(element.text) for element in raiz.findall(".//employeeNo") if element.text]
    except (ET.ParseError, ValueError):
        raise HTTPException(status_code=400, detail="Payload XML inválido")

    if not numeros:
        raise HTTPException(status_code=400, detail="employeeNo requerido")

    for numero in numeros:
        Personas_Mock.pop(numero, None)

    return Response(status_code=200, media_type="application/xml", content='<ResponseStatus version="2.0"><statusCode>1</statusCode><statusString>OK</statusString></ResponseStatus>')


if __name__ == "__main__":
    # Host y puerto local asignados para el mock
    Host_Simulador = "127.0.0.1"
    Puerto_Simulador = 8080

    print(f"[*] Iniciando Simulador Hikvision en http://{Host_Simulador}:{Puerto_Simulador}")
    uvicorn.run(App_Servidor, host=Host_Simulador, port=Puerto_Simulador)