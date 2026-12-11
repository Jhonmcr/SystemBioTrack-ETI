# SUMMARY: Crea o actualiza el usuario Superadmin desde datos personales y cédula.
"""Ejecutar desde backend: python scripts/create_superadmin.py --cedula ... --password ..."""

import argparse
from datetime import time

from app.core.security import hashear_contrasena
from app.db.models import Cargo, Empleado, Horario, Rol, Usuario
from app.db.session import Sesion_Local


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--nombre", default="Administrador")
    parser.add_argument("--apellido", default="General")
    parser.add_argument("--cedula", required=True)
    parser.add_argument("--password", required=True)
    args = parser.parse_args()

    cedula = args.cedula.strip()
    if not cedula.isdigit():
        raise SystemExit("La cédula debe contener solamente dígitos")
    if len(args.password) < 4:
        raise SystemExit("La contraseña debe tener al menos 4 caracteres")

    db = Sesion_Local()
    try:
        rol = db.query(Rol).filter(Rol.nombre_rol == "Superadmin").first()
        if rol is None:
            rol = Rol(nombre_rol="Superadmin")
            db.add(rol)
            db.flush()

        cargo = db.query(Cargo).filter(Cargo.nombre_cargo == "Administrativo").first()
        if cargo is None:
            cargo = Cargo(nombre_cargo="Administrativo")
            db.add(cargo)
            db.flush()

        horario = db.query(Horario).filter(Horario.nombre_horario == "Mañana").first()
        if horario is None:
            horario = Horario(
                nombre_horario="Mañana",
                hora_entrada_teorica=time(7, 0),
                hora_salida_teorica=time(12, 0),
                minutos_tolerancia=15,
            )
            db.add(horario)
            db.flush()

        empleado = db.query(Empleado).filter(Empleado.cedula == cedula).first()
        if empleado is None:
            empleado = Empleado(
                nombre=args.nombre.strip(),
                apellido=args.apellido.strip(),
                cedula=cedula,
                id_empleado_biometrico=int(cedula),
                cargo_id=cargo.id,
                horario_id=horario.id,
                activo=True,
            )
            db.add(empleado)
            db.flush()

        usuario = db.query(Usuario).filter(Usuario.empleado_id == empleado.id).first()
        if usuario is None:
            usuario = Usuario(
                empleado_id=empleado.id,
                contrasena_hash=hashear_contrasena(args.password),
                rol_id=rol.id,
            )
            db.add(usuario)
        else:
            usuario.rol_id = rol.id
            usuario.contrasena_hash = hashear_contrasena(args.password)

        db.commit()
        print(f"Superadmin listo. Usuario: cédula {cedula}")
    finally:
        db.close()


if __name__ == "__main__":
    main()
