// SUMMARY: Muestra el detalle y las acciones de revisión de una solicitud.
import { useEffect, useState } from "react";
import {
  decidirAusencia,
  obtenerUrlPdf,
} from "../services/justificativosService";
import JustificativosIcon from "./JustificativosIcon";

/** Comentario: Formatea la fecha de solicitud sin asumir que siempre existe. */
function formatoFechaSolicitud(valor) {
  if (!valor) return "Fecha de registro no disponible";
  const fecha = new Date(valor);
  if (Number.isNaN(fecha.getTime())) return "Fecha de registro no disponible";
  return `Registrado el ${new Intl.DateTimeFormat("es", {
    dateStyle: "long",
    timeStyle: "short",
  }).format(fecha)}`;
}

/** Comentario: Presenta la inspección y permite decidir solicitudes pendientes. */
export default function InspeccionAusenciaModal({
  ausencia,
  usuario,
  empleados,
  tipos,
  permiteGestionar,
  onCerrar,
  onActualizada,
}) {
  const [procesando, setProcesando] = useState(false);
  const [descargando, setDescargando] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!ausencia) return undefined;
    function cerrarConEscape(event) {
      if (event.key === "Escape" && !procesando) onCerrar();
    }
    window.addEventListener("keydown", cerrarConEscape);
    return () => window.removeEventListener("keydown", cerrarConEscape);
  }, [ausencia, procesando, onCerrar]);

  if (!ausencia) return null;

  const empleado =
    empleados.find((item) => item.id === ausencia.empleado_id) ||
    (usuario?.empleado?.id === ausencia.empleado_id
      ? usuario.empleado
      : null);
  const tipo = tipos.find((item) => item.id === ausencia.tipo_ausencia_id);
  const nombreEmpleado = empleado
    ? `${empleado.nombre} ${empleado.apellido}`
    : `Empleado #${ausencia.empleado_id}`;
  const dias =
    Math.floor(
      (Date.parse(`${ausencia.fecha_fin}T00:00:00Z`) -
        Date.parse(`${ausencia.fecha_inicio}T00:00:00Z`)) /
        86_400_000,
    ) + 1;
  const pendiente = ausencia.estado_aprobacion === "Pendiente";

  /** Comentario: Descarga el archivo privado y libera la URL temporal después. */
  async function descargarPdf() {
    setError("");
    setDescargando(true);
    try {
      const url = await obtenerUrlPdf(ausencia.id);
      const enlace = document.createElement("a");
      enlace.href = url;
      enlace.download = `justificativo_${ausencia.id}.pdf`;
      document.body.appendChild(enlace);
      enlace.click();
      enlace.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
    } catch (errorDescarga) {
      setError(errorDescarga.message);
    } finally {
      setDescargando(false);
    }
  }

  /** Comentario: Envía la decisión del revisor al endpoint oficial del backend. */
  async function resolverSolicitud(estadoAprobacion) {
    setError("");
    setProcesando(true);
    try {
      await decidirAusencia(
        ausencia.id,
        estadoAprobacion,
        usuario.id,
      );
      onActualizada(
        `Solicitud ${estadoAprobacion === "Aprobado" ? "aprobada" : "rechazada"}.`,
      );
    } catch (errorDecision) {
      setError(errorDecision.message);
      setProcesando(false);
    }
  }

  function obtenerDetalleEmpleado() {
    const cedula = empleado?.cedula ? `C.I. ${empleado.cedula}` : null;
    const cargo = empleado?.cargo?.nombre_cargo;
    return [cedula, cargo].filter(Boolean).join(" • ");
  }

  return (
    <div
      id="modal-inspeccion"
      className="justificativos-overlay"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !procesando) onCerrar();
      }}
    >
      <section
        className="justificativos-modal justificativos-modal--inspeccion"
        role="dialog"
        aria-modal="true"
        aria-labelledby="justificativos-modal-inspeccion-titulo"
      >
        <header className="justificativos-modal-cabecera">
          <div className="justificativos-modal-titulo">
            <span className="justificativos-icono-principal">
              <JustificativosIcon nombre="inspeccion" size={20} />
            </span>
            <div className="justificativos-modal-encabezado-texto">
              <div className="justificativos-modal-titulo-fila">
                <h2 id="justificativos-modal-inspeccion-titulo">
                  Inspección de Solicitud{" "}
                  <span className="justificativos-id-modal">
                    #AUS-{String(ausencia.id).padStart(4, "0")}
                  </span>
                </h2>
                <span
                  className={`justificativos-estado justificativos-estado--${ausencia.estado_aprobacion.toLowerCase()}`}
                >
                  {ausencia.estado_aprobacion}
                </span>
              </div>
              <p>{formatoFechaSolicitud(ausencia.fecha_solicitud)}</p>
            </div>
          </div>
          <button
            className="justificativos-icono-boton"
            type="button"
            onClick={onCerrar}
            aria-label="Cerrar inspección"
            disabled={procesando}
          >
            <JustificativosIcon nombre="cerrar" size={20} />
          </button>
        </header>

        <div className="justificativos-modal-contenido">
          <div className="justificativos-inspeccion-empleado">
            <div>
              <strong>{nombreEmpleado}</strong>
              <span>{obtenerDetalleEmpleado() || "Datos del empleado"}</span>
            </div>
            {empleado?.cargo?.nombre_cargo && (
              <span className="justificativos-cargo">
                {empleado.cargo.nombre_cargo}
              </span>
            )}
          </div>

          <div className="justificativos-detalles-fila">
            <div className="justificativos-detalle">
              <span>Tipo de Ausencia</span>
              <strong>
                {tipo?.nombre_tipo || `Tipo #${ausencia.tipo_ausencia_id}`}
              </strong>
            </div>
            <div className="justificativos-detalle">
              <span>Período Solicitado</span>
              <strong>
                {ausencia.fecha_inicio} → {ausencia.fecha_fin} ({dias}{" "}
                {dias === 1 ? "día" : "días"})
              </strong>
            </div>
          </div>

          <div className="justificativos-detalle justificativos-detalle--descripcion">
            <span>Diagnóstico Médico / Justificación</span>
            <p>{ausencia.descripcion || "Sin descripción proporcionada."}</p>
          </div>

          {ausencia.tiene_archivo_pdf && (
            <div className="justificativos-adjunto">
              <div className="justificativos-adjunto-info">
                <JustificativosIcon nombre="pdf" size={22} />
                <div>
                  <strong>Justificativo PDF adjunto</strong>
                  <span>Documento almacenado de forma privada</span>
                </div>
              </div>
              <button
                className="justificativos-boton justificativos-boton--primario"
                type="button"
                onClick={descargarPdf}
                disabled={descargando}
              >
                <JustificativosIcon nombre="descargar" size={15} />
                {descargando ? "Descargando..." : "Descargar"}
              </button>
            </div>
          )}

          {error && (
            <p className="justificativos-mensaje-error" role="alert">
              {error}
            </p>
          )}
        </div>

        <footer className="justificativos-modal-pie justificativos-modal-pie--inspeccion">
          <span>
            {permiteGestionar && pendiente
              ? `Resolución como ${usuario?.empleado?.nombre || "revisor"}`
              : "Detalle de la solicitud"}
          </span>
          {permiteGestionar && pendiente && (
            <div className="justificativos-acciones-modal">
              <button
                className="justificativos-boton justificativos-boton--rechazar"
                type="button"
                onClick={() => resolverSolicitud("Rechazado")}
                disabled={procesando}
              >
                Rechazar
              </button>
              <button
                className="justificativos-boton justificativos-boton--aprobar"
                type="button"
                onClick={() => resolverSolicitud("Aprobado")}
                disabled={procesando}
              >
                <JustificativosIcon nombre="correcto" size={16} />
                {procesando ? "Procesando..." : "Aprobar Solicitud"}
              </button>
            </div>
          )}
        </footer>
      </section>
    </div>
  );
}
