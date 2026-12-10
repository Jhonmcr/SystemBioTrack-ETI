// SUMMARY: Presenta el modal para registrar una solicitud de ausencia.
import { useEffect, useRef, useState } from "react";
import { crearAusencia } from "../services/justificativosService";
import JustificativosIcon from "./JustificativosIcon";

const TAMANO_MAXIMO_PDF = 5 * 1024 * 1024;

/** Comentario: Calcula la duración inclusiva del período seleccionado. */
function calcularDuracion(fechaInicio, fechaFin) {
  if (!fechaInicio || !fechaFin || fechaFin < fechaInicio) return 0;
  const inicio = Date.parse(`${fechaInicio}T00:00:00Z`);
  const fin = Date.parse(`${fechaFin}T00:00:00Z`);
  return Math.floor((fin - inicio) / 86_400_000) + 1;
}

/** Comentario: Muestra el formulario multipart integrado con el servicio real. */
export default function SolicitudAusenciaForm({
  abierto,
  usuario,
  empleados,
  tipos,
  errorTipos,
  errorEmpleados,
  permiteSeleccionarEmpleado,
  onCerrar,
  onCreada,
}) {
  const empleadoPropioId = usuario?.empleado?.id;
  const [formulario, setFormulario] = useState({
    empleado_id: empleadoPropioId ? String(empleadoPropioId) : "",
    tipo_ausencia_id: "",
    fecha_inicio: "",
    fecha_fin: "",
    descripcion: "",
  });
  const [archivoPdf, setArchivoPdf] = useState(null);
  const [errorArchivo, setErrorArchivo] = useState("");
  const [errorEnvio, setErrorEnvio] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [arrastrando, setArrastrando] = useState(false);
  const selectorArchivo = useRef(null);
  const duracion = calcularDuracion(
    formulario.fecha_inicio,
    formulario.fecha_fin,
  );

  useEffect(() => {
    if (!abierto) return undefined;
    function cerrarConEscape(event) {
      if (event.key === "Escape" && !enviando) onCerrar();
    }
    window.addEventListener("keydown", cerrarConEscape);
    return () => window.removeEventListener("keydown", cerrarConEscape);
  }, [abierto, enviando, onCerrar]);

  if (!abierto) return null;

  /** Comentario: Mantiene actualizados los campos controlados del formulario. */
  function cambiarCampo(event) {
    const { name, value } = event.target;
    setFormulario((actual) => ({ ...actual, [name]: value }));
  }

  /** Comentario: Rechaza archivos que no sean PDF o excedan los cinco megabytes. */
  function seleccionarArchivo(archivo) {
    setErrorArchivo("");
    if (!archivo) {
      setArchivoPdf(null);
      return;
    }
    if (!archivo.name.toLowerCase().endsWith(".pdf")) {
      setErrorArchivo("El archivo debe tener extensión .pdf.");
      setArchivoPdf(null);
      return;
    }
    if (archivo.size > TAMANO_MAXIMO_PDF) {
      setErrorArchivo("El archivo PDF no puede superar los 5 MB.");
      setArchivoPdf(null);
      return;
    }
    setArchivoPdf(archivo);
  }

  /** Comentario: Valida el rango y envía la solicitud mediante multipart/form-data. */
  async function enviarSolicitud(event) {
    event.preventDefault();
    setErrorEnvio("");

    if (
      !formulario.fecha_inicio ||
      !formulario.fecha_fin ||
      formulario.fecha_fin < formulario.fecha_inicio
    ) {
      setErrorEnvio("La fecha de fin debe ser igual o posterior a la fecha de inicio.");
      return;
    }
    if (errorArchivo) return;

    const empleadoId = permiteSeleccionarEmpleado
      ? formulario.empleado_id
      : empleadoPropioId;
    if (!empleadoId) {
      setErrorEnvio("No se encontró un empleado asociado a la solicitud.");
      return;
    }

    const formularioHtml = event.currentTarget;
    setEnviando(true);
    try {
      await crearAusencia(
        {
          ...formulario,
          empleado_id: Number(empleadoId),
          tipo_ausencia_id: Number(formulario.tipo_ausencia_id),
        },
        archivoPdf,
      );
      setFormulario({
        empleado_id: permiteSeleccionarEmpleado
          ? String(empleadoId)
          : String(empleadoPropioId || ""),
        tipo_ausencia_id: "",
        fecha_inicio: "",
        fecha_fin: "",
        descripcion: "",
      });
      setArchivoPdf(null);
      setErrorArchivo("");
      formularioHtml.reset();
      onCreada();
    } catch (error) {
      setErrorEnvio(error.message);
    } finally {
      setEnviando(false);
    }
  }

  function obtenerNombreEmpleado(empleado) {
    const identificacion = empleado.cedula ? ` — C.I. ${empleado.cedula}` : "";
    const cargo = empleado.cargo?.nombre_cargo
      ? ` (${empleado.cargo.nombre_cargo})`
      : "";
    return `${empleado.nombre} ${empleado.apellido}${identificacion}${cargo}`;
  }

  return (
    <div
      id="modal-nueva-solicitud"
      className="justificativos-overlay"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !enviando) onCerrar();
      }}
    >
      <form
        className="justificativos-modal justificativos-modal--formulario"
        onSubmit={enviarSolicitud}
        aria-labelledby="justificativos-modal-nueva-titulo"
        aria-modal="true"
        role="dialog"
      >
        <header className="justificativos-modal-cabecera">
          <div className="justificativos-modal-titulo">
            <span className="justificativos-icono-principal">
              <JustificativosIcon nombre="agregar" size={20} />
            </span>
            <div>
              <h2 id="justificativos-modal-nueva-titulo">
                Nueva Solicitud de Permiso o Reposo
              </h2>
              <p>Registre la ausencia y adjunte el soporte legal requerido.</p>
            </div>
          </div>
          <button
            className="justificativos-icono-boton"
            type="button"
            onClick={onCerrar}
            aria-label="Cerrar formulario"
            disabled={enviando}
          >
            <JustificativosIcon nombre="cerrar" size={20} />
          </button>
        </header>

        <div className="justificativos-modal-contenido">
          {errorEmpleados && permiteSeleccionarEmpleado && (
            <p className="justificativos-aviso" role="status">
              No se pudo cargar el listado general de empleados. Puede continuar
              con el empleado asociado a su sesión.
            </p>
          )}

          <label className="justificativos-campo">
            <span>Funcionario Titular *</span>
            <select
              name="empleado_id"
              value={
                permiteSeleccionarEmpleado
                  ? formulario.empleado_id
                  : String(empleadoPropioId || "")
              }
              onChange={cambiarCampo}
              disabled={!permiteSeleccionarEmpleado}
              required
            >
              <option value="">Seleccione un empleado</option>
              {empleados.map((empleado) => (
                <option key={empleado.id} value={empleado.id}>
                  {obtenerNombreEmpleado(empleado)}
                </option>
              ))}
            </select>
          </label>

          <div className="justificativos-form-fila">
            <label className="justificativos-campo">
              <span>Tipo de Ausencia *</span>
              <select
                name="tipo_ausencia_id"
                value={formulario.tipo_ausencia_id}
                onChange={cambiarCampo}
                disabled={Boolean(errorTipos) || tipos.length === 0}
                required
              >
                <option value="">
                  {errorTipos ? "No disponible" : "Seleccione un tipo"}
                </option>
                {tipos.map((tipo) => (
                  <option key={tipo.id} value={tipo.id}>
                    {tipo.nombre_tipo}
                  </option>
                ))}
              </select>
              {errorTipos && (
                <small className="justificativos-texto-error">{errorTipos}</small>
              )}
            </label>
            <div className="justificativos-campo">
              <span>Duración</span>
              <div className="justificativos-duracion">
                {duracion > 0
                  ? `${duracion} ${duracion === 1 ? "día" : "días"}`
                  : "—"}
              </div>
            </div>
          </div>

          <div className="justificativos-form-fila">
            <label className="justificativos-campo">
              <span>Fecha Inicio *</span>
              <input
                type="date"
                name="fecha_inicio"
                value={formulario.fecha_inicio}
                onChange={cambiarCampo}
                required
              />
            </label>
            <label className="justificativos-campo">
              <span>Fecha Fin *</span>
              <input
                type="date"
                name="fecha_fin"
                min={formulario.fecha_inicio || undefined}
                value={formulario.fecha_fin}
                onChange={cambiarCampo}
                required
              />
            </label>
          </div>

          <label className="justificativos-campo">
            <span>Descripción / Justificación</span>
            <textarea
              name="descripcion"
              rows="3"
              value={formulario.descripcion}
              onChange={cambiarCampo}
              placeholder="Describa el motivo de la solicitud (opcional)"
            />
          </label>

          <div className="justificativos-campo">
            <span>Soporte Digitalizado (PDF, opcional)</span>
            <button
              className={`justificativos-zona-archivo${arrastrando ? " arrastrando" : ""}`}
              type="button"
              onClick={() => selectorArchivo.current?.click()}
              onDragOver={(event) => {
                event.preventDefault();
                setArrastrando(true);
              }}
              onDragLeave={() => setArrastrando(false)}
              onDrop={(event) => {
                event.preventDefault();
                setArrastrando(false);
                seleccionarArchivo(event.dataTransfer.files?.[0] || null);
              }}
            >
              <JustificativosIcon nombre="subir" size={25} />
              <strong>
                {archivoPdf?.name || "Haga clic o arrastre el archivo PDF"}
              </strong>
              <small>Máx. 5 MB • Archivo PDF</small>
            </button>
            <input
              ref={selectorArchivo}
              className="justificativos-entrada-archivo"
              type="file"
              accept=".pdf,application/pdf"
              onChange={(event) =>
                seleccionarArchivo(event.target.files?.[0] || null)
              }
              aria-label="Adjuntar justificativo PDF opcional"
            />
            {errorArchivo && (
              <small className="justificativos-texto-error" role="alert">
                {errorArchivo}
              </small>
            )}
          </div>

          {errorEnvio && (
            <p className="justificativos-texto-error" role="alert">
              {errorEnvio}
            </p>
          )}
        </div>

        <footer className="justificativos-modal-pie">
          <button
            className="justificativos-boton justificativos-boton--neutro"
            type="button"
            onClick={onCerrar}
            disabled={enviando}
          >
            Cancelar
          </button>
          <button
            className="justificativos-boton justificativos-boton--primario"
            type="submit"
            disabled={enviando || Boolean(errorTipos)}
          >
            {enviando ? "Registrando..." : "Registrar Solicitud"}
          </button>
        </footer>
      </form>
    </div>
  );
}
