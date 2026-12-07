-- SUMMARY: Actualiza PostgreSQL para personal activo y tolerancia configurable.
ALTER TABLE horario ADD COLUMN IF NOT EXISTS minutos_tolerancia INTEGER NOT NULL DEFAULT 15;
ALTER TABLE empleado ADD COLUMN IF NOT EXISTS activo BOOLEAN NOT NULL DEFAULT true;

UPDATE horario SET
    nombre_horario = 'Mañana',
    hora_entrada_teorica = '07:00:00',
    hora_salida_teorica = '12:00:00',
    minutos_tolerancia = 15
WHERE id = 1;

UPDATE horario SET
    nombre_horario = 'Tarde',
    hora_entrada_teorica = '13:00:00',
    hora_salida_teorica = '17:00:00',
    minutos_tolerancia = 15
WHERE id = 2;

INSERT INTO horario (id, nombre_horario, hora_entrada_teorica, hora_salida_teorica, minutos_tolerancia)
SELECT 3, 'Mixto', '08:00:00', '16:00:00', 15
WHERE NOT EXISTS (SELECT 1 FROM horario WHERE id = 3);

INSERT INTO cargo (id, nombre_cargo)
SELECT 1, 'Administrativo'
WHERE NOT EXISTS (SELECT 1 FROM cargo WHERE id = 1);

INSERT INTO cargo (id, nombre_cargo)
SELECT 2, 'Docente'
WHERE NOT EXISTS (SELECT 1 FROM cargo WHERE id = 2);

CREATE UNIQUE INDEX IF NOT EXISTS ux_cargo_nombre ON cargo (nombre_cargo);
CREATE UNIQUE INDEX IF NOT EXISTS ux_horario_nombre ON horario (nombre_horario);
