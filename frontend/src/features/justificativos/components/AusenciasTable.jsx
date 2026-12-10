// SUMMARY: Filtra solicitudes reales y presenta la tabla con paginación.
import { useEffect, useMemo, useState } from "react";
import { listarTodasAusencias } from "../services/justificativosService";
import JustificativosIcon from "./JustificativosIcon";

const TAMANO_PAGINA = 10;

/** Comentario: Compara texto normalizado para búsquedas tolerantes a mayúsculas. */
function normalizarTexto(valor) {
  return String(valor || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

/** Comentario: Calcula los días calendario inclusivos del período solicitado. */
function calcularDias(fechaInicio, fechaFin) {
  const inicio = Date.parse(`${fechaInicio}T00:00:00Z`);
  const fin = Date.parse(`${fechaFin}T00:00:00Z`);
  return Math.floor((fin - inicio) / 86_400_000) + 1;
}

/** Comentario: Muestra filtros, estados, inspección y paginación del listado. */
export default function AusenciasTable({
  usuario,
  empleados,
  tipos,
  permiteGestionar,
  actualizacion,
  onInspeccionar,
  onDescargarPdf,
}) {
  const [busqueda, setBusqueda] = useState("");
  const [estado, setEstado] = useState("");
  const [tipoAusenciaId, setTipoAusenciaId] = useState("");
  const [fechaDesde, setFechaDesde] = useState("");
  const [fechaHasta, setFechaHasta] = useState("");
  const [solicitudes, setSolicitudes] = useState([]);
  const [pagina, setPagina] = useState(0);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let vigente = true;
    const filtros = {
      estado_aprobacion: estado,
      fecha_desde: fechaDesde,
      fecha_hasta: fechaHasta,
      ...(!permiteGestionar && usuario?.empleado?.id
        ? { empleado_id: usuario.empleado.id }
        : {}),
    };

    listarTodasAusencias(filtros)
      .then((datos) => {
        if (!vigente) return;
        setSolicitudes(datos);
        setError("");
      })
      .catch((errorCarga) => {
        if (vigente) setError(errorCarga.message);
      })
      .finally(() => {
        if (vigente) setCargando(false);
      });

    return () => {
      vigente = false;
    };
  }, [
    estado,
    fechaDesde,
    fechaHasta,
    permiteGestionar,
    usuario?.empleado?.id,
    actualizacion,
  ]);

  const empleadosPorId = useMemo(
    () => new Map(empleados.map((empleado) => [empleado.id, empleado])),
    [empleados],
  );
  const tiposPorId = useMemo(
    () => new Map(tipos.map((tipo) => [tipo.id, tipo.nombre_tipo])),
    [tipos],
  );

  const solicitudesFiltradas = useMemo(() => {
    const texto = normalizarTexto(busqueda);
    return solicitudes.filter((ausencia) => {
      const empleado =
        empleadosPorId.get(ausencia.empleado_id) ||
        (usuario?.empleado?.id === ausencia.empleado_id
          ? usuario.empleado
          : null);
      const datosEmpleado = normalizarTexto(
        [
          empleado?.nombre,
          empleado?.apellido,
          empleado?.cedula,
          empleado?.cargo?.nombre_cargo,
        ]
          .filter(Boolean)
          .join(" "),
      );
      const coincideTexto =
        !texto ||
        datosEmpleado.includes(texto) ||
        normalizarTexto(`Empleado ${ausencia.empleado_id}`).includes(texto);
      const coincideTipo =
        !tipoAusenciaId ||
        String(ausencia.tipo_ausencia_id) === tipoAusenciaId;
      return coincideTexto && coincideTipo;
    });
  }, [
    busqueda,
    empleadosPorId,
    solicitudes,
    tipoAusenciaId,
    usuario,
  ]);

  const totalPaginas = Math.ceil(
    solicitudesFiltradas.length / TAMANO_PAGINA,
  );
  const indiceInicial = pagina * TAMANO_PAGINA;
  const solicitudesVisibles = solicitudesFiltradas.slice(
    indiceInicial,
    indiceInicial + TAMANO_PAGINA,
  );

  /** Comentario: Reinicia la página cuando cambia cualquiera de los filtros. */
  function cambiarFiltro(setter, valor, requiereConsulta = false) {
    setPagina(0);
    if (requiereConsulta) setCargando(true);
    setter(valor);
  }

  /** Comentario: Deja los controles en su estado inicial sin nueva petición. */
  function limpiarFiltros() {
    setPagina(0);
    setBusqueda("");
    setEstado("");
    setTipoAusenciaId("");
    setFechaDesde("");
    setFechaHasta("");
  }

  /** Comentario: Resuelve datos de empleado para cédula y cargo visibles. */
  function empleadoParaAusencia(ausencia) {
    return (
      empleadosPorId.get(ausencia.empleado_id) ||
      (usuario?.empleado?.id === ausencia.empleado_id
        ? usuario.empleado
        : null)
    );
  }

  return (
    <>
      <section className="justificativos-filtros-tarjeta">
        <div className="justificativos-filtros-fila">
          <label className="justificativos-busqueda">
            <JustificativosIcon nombre="buscar" size={17} />
            <input
              type="search"
              value={busqueda}
              onChange={(event) => cambiarFiltro(setBusqueda, event.target.value)}
              placeholder="Buscar por nombre o cédula..."
              aria-label="Buscar por nombre o cédula"
            />
          </label>

          <label className="justificativos-filtro-select">
            <span className="justificativos-oculto">Estado</span>
            <select
              value={estado}
              onChange={(event) =>
                cambiarFiltro(setEstado, event.target.value, true)
              }
              aria-label="Filtrar por estado"
            >
              <option value="">Estado: Todos</option>
              <option value="Pendiente">Pendiente</option>
              <option value="Aprobado">Aprobado</option>
              <option value="Rechazado">Rechazado</option>
            </select>
          </label>

          <label className="justificativos-filtro-select">
            <span className="justificativos-oculto">Tipo de ausencia</span>
            <select
              value={tipoAusenciaId}
              onChange={(event) =>
                cambiarFiltro(setTipoAusenciaId, event.target.value)
              }
              aria-label="Filtrar por tipo de ausencia"
            >
              <option value="">Tipo: Todos</option>
              {tipos.map((tipo) => (
                <option key={tipo.id} value={tipo.id}>
                  {tipo.nombre_tipo}
                </option>
              ))}
            </select>
          </label>

          <div className="justificativos-rango-fechas">
            <JustificativosIcon nombre="calendario" size={16} />
            <input
              type="date"
              value={fechaDesde}
              onChange={(event) =>
                cambiarFiltro(setFechaDesde, event.target.value, true)
              }
              aria-label="Fecha desde"
            />
            <span aria-hidden="true">→</span>
            <input
              type="date"
              min={fechaDesde || undefined}
              value={fechaHasta}
              onChange={(event) =>
                cambiarFiltro(setFechaHasta, event.target.value, true)
              }
              aria-label="Fecha hasta"
            />
          </div>

          <button
            className="justificativos-boton-limpiar"
            type="button"
            onClick={limpiarFiltros}
          >
            <JustificativosIcon nombre="limpiar" size={16} />
            <span>Limpiar filtros</span>
          </button>
        </div>
        <div className="justificativos-filtros-resumen">
          <span>
            {cargando
              ? "Cargando solicitudes..."
              : `${solicitudesFiltradas.length} solicitudes encontradas`}
          </span>
          {error && (
            <span className="justificativos-texto-error" role="alert">
              {error}
            </span>
          )}
        </div>
      </section>

      <section className="justificativos-tabla-card" aria-label="Solicitudes">
        <div className="justificativos-tabla-contenedor">
          <table className="justificativos-tabla">
            <thead>
              <tr>
                <th>ID</th>
                <th>EMPLEADO</th>
                <th>TIPO DE AUSENCIA</th>
                <th>PERÍODO</th>
                <th>ESTADO</th>
              </tr>
            </thead>
            <tbody>
              {cargando ? (
                <tr>
                  <td className="justificativos-tabla-vacia" colSpan="5">
                    Cargando solicitudes...
                  </td>
                </tr>
              ) : error && solicitudes.length === 0 ? (
                <tr>
                  <td className="justificativos-tabla-vacia" colSpan="5">
                    No se pudieron cargar las solicitudes.
                  </td>
                </tr>
              ) : solicitudesVisibles.length === 0 ? (
                <tr>
                  <td className="justificativos-tabla-vacia" colSpan="5">
                    No hay solicitudes que coincidan con los filtros.
                  </td>
                </tr>
              ) : (
                solicitudesVisibles.map((ausencia) => {
                  const empleado = empleadoParaAusencia(ausencia);
                  const nombreEmpleado = empleado
                    ? `${empleado.nombre} ${empleado.apellido}`
                    : `Empleado #${ausencia.empleado_id}`;
                  const detalleEmpleado = [
                    empleado?.cedula ? `C.I. ${empleado.cedula}` : null,
                    empleado?.cargo?.nombre_cargo,
                  ]
                    .filter(Boolean)
                    .join(" • ");

                  return (
                    <tr
                      key={ausencia.id}
                      className={`justificativos-fila ${
                        ausencia.estado_aprobacion === "Pendiente"
                          ? "justificativos-fila--pendiente"
                          : ""
                      }`}
                      onClick={() => onInspeccionar(ausencia)}
                      onKeyDown={(event) => {
                        if (event.key === "Enter") onInspeccionar(ausencia);
                      }}
                      tabIndex="0"
                    >
                      <td className="justificativos-id-celda">
                        #AUS-{String(ausencia.id).padStart(4, "0")}
                      </td>
                      <td>
                        <div className="justificativos-empleado-celda">
                          <div className="justificativos-empleado-nombre">
                            <strong>{nombreEmpleado}</strong>
                            <button
                              className="justificativos-boton-icono"
                              type="button"
                              title="Inspeccionar solicitud"
                              aria-label={`Inspeccionar solicitud de ${nombreEmpleado}`}
                              onClick={(event) => {
                                event.stopPropagation();
                                onInspeccionar(ausencia);
                              }}
                            >
                              <JustificativosIcon nombre="ojo" size={16} />
                            </button>
                          </div>
                          <div className="justificativos-empleado-detalle">
                            <span>{detalleEmpleado || "Datos no disponibles"}</span>
                            {ausencia.tiene_archivo_pdf && (
                              <button
                                className="justificativos-pdf-marca"
                                type="button"
                                title="Descargar justificativo PDF"
                                aria-label={`Descargar PDF de la solicitud ${ausencia.id}`}
                                onClick={(event) => {
                                  event.stopPropagation();
                                  onDescargarPdf(ausencia);
                                }}
                              >
                                <JustificativosIcon nombre="pdf" size={16} />
                              </button>
                            )}
                          </div>
                        </div>
                      </td>
                      <td>
                        {tiposPorId.get(ausencia.tipo_ausencia_id) ||
                          `Tipo #${ausencia.tipo_ausencia_id}`}
                      </td>
                      <td>
                        <span className="justificativos-periodo">
                          {ausencia.fecha_inicio} → {ausencia.fecha_fin}
                        </span>
                        <small>
                          {calcularDias(ausencia.fecha_inicio, ausencia.fecha_fin)}{" "}
                          {calcularDias(ausencia.fecha_inicio, ausencia.fecha_fin) ===
                          1
                            ? "día"
                            : "días"}
                        </small>
                      </td>
                      <td>
                        <span
                          className={`justificativos-estado justificativos-estado--${ausencia.estado_aprobacion.toLowerCase()}`}
                        >
                          <i />
                          {ausencia.estado_aprobacion}
                        </span>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        <footer className="justificativos-paginacion">
          <span>
            Mostrando{" "}
            {solicitudesFiltradas.length === 0 ? 0 : indiceInicial + 1}–
            {Math.min(
              indiceInicial + TAMANO_PAGINA,
              solicitudesFiltradas.length,
            )}{" "}
            de {solicitudesFiltradas.length} registros (Página{" "}
            {totalPaginas === 0 ? 0 : pagina + 1} de {totalPaginas})
          </span>
          <div className="justificativos-paginacion-controles">
            <button
              type="button"
              className="justificativos-pagina-anterior"
              disabled={pagina === 0 || cargando}
              onClick={() => setPagina((actual) => Math.max(0, actual - 1))}
            >
              <JustificativosIcon nombre="anterior" size={16} />
              Anterior
            </button>
            <span className="justificativos-numero-pagina">
              {totalPaginas === 0 ? "0" : String(pagina + 1)}
            </span>
            <button
              type="button"
              className="justificativos-pagina-siguiente"
              disabled={cargando || pagina + 1 >= totalPaginas}
              onClick={() => setPagina((actual) => actual + 1)}
            >
              Siguiente
              <JustificativosIcon nombre="siguiente" size={16} />
            </button>
          </div>
        </footer>
      </section>
    </>
  );
}
