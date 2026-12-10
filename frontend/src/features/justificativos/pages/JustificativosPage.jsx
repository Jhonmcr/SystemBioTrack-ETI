// SUMMARY: Organiza las solicitudes, los indicadores y los modales del Módulo 4.
import { useEffect, useState } from "react";
import { useAuth } from "../../../context/useAuth";
import { listEmployees } from "../../personal/services/personalService";
import {
  getTiposAusencia,
  listarAusencias,
  obtenerUrlPdf,
} from "../services/justificativosService";
import AusenciasTable from "../components/AusenciasTable";
import InspeccionAusenciaModal from "../components/InspeccionAusenciaModal";
import JustificativosIcon from "../components/JustificativosIcon";
import JustificativosShell from "../components/JustificativosShell";
import SolicitudAusenciaForm from "../components/SolicitudAusenciaForm";
import "./justificativos.css";

const ROLES_GESTORES = ["Superadmin", "Administrador", "Admin"];
const ESTADOS_RESUMEN = ["Pendiente", "Aprobado", "Rechazado"];

/** Comentario: Representa un indicador dinámico con barra proporcional. */
function TarjetaIndicador({
  etiqueta,
  valor,
  descripcion,
  icono,
  color,
  porcentaje,
}) {
  return (
    <article className={`justificativos-kpi justificativos-kpi--${color}`}>
      <div className="justificativos-kpi-cabecera">
        <div>
          <span className="justificativos-kpi-etiqueta">{etiqueta}</span>
          <div className="justificativos-kpi-valor-fila">
            <strong>{valor}</strong>
            <span>{descripcion}</span>
          </div>
        </div>
        <span className="justificativos-kpi-icono">
          <JustificativosIcon nombre={icono} size={20} />
        </span>
      </div>
      <div className="justificativos-kpi-barra">
        <span style={{ width: `${porcentaje}%` }} />
      </div>
    </article>
  );
}

/** Comentario: Consulta en paralelo los totales para las tarjetas KPI. */
function consultarResumen(filtros) {
  return Promise.all([
    listarAusencias({ ...filtros, limit: 1, offset: 0 }),
    ...ESTADOS_RESUMEN.map((estado_aprobacion) =>
      listarAusencias({
        ...filtros,
        estado_aprobacion,
        limit: 1,
        offset: 0,
      }),
    ),
  ]);
}

/** Comentario: Coordina datos reales, acciones y presentación del módulo. */
export default function JustificativosPage() {
  const { usuario } = useAuth();
  const permiteGestionar = ROLES_GESTORES.includes(usuario?.nombre_rol);
  const [empleados, setEmpleados] = useState(() =>
    usuario?.empleado ? [usuario.empleado] : [],
  );
  const [errorEmpleados, setErrorEmpleados] = useState("");
  const [tipos, setTipos] = useState([]);
  const [errorTipos, setErrorTipos] = useState("");
  const [resumen, setResumen] = useState({
    total: 0,
    pendiente: 0,
    aprobado: 0,
    rechazado: 0,
  });
  const [cargandoResumen, setCargandoResumen] = useState(true);
  const [errorResumen, setErrorResumen] = useState("");
  const [notificaciones, setNotificaciones] = useState([]);
  const [errorNotificaciones, setErrorNotificaciones] = useState("");
  const [cargandoNotificaciones, setCargandoNotificaciones] = useState(true);
  const [mensaje, setMensaje] = useState("");
  const [errorPdf, setErrorPdf] = useState("");
  const [actualizacion, setActualizacion] = useState(0);
  const [formularioAbierto, setFormularioAbierto] = useState(false);
  const [ausenciaInspeccionada, setAusenciaInspeccionada] = useState(null);

  useEffect(() => {
    if (!permiteGestionar) return undefined;
    let vigente = true;
    listEmployees(true)
      .then((datos) => {
        if (!vigente) return;
        const empleadosDisponibles =
          datos.length > 0
            ? datos
            : usuario?.empleado
              ? [usuario.empleado]
              : [];
        setEmpleados(empleadosDisponibles);
        setErrorEmpleados("");
      })
      .catch((error) => {
        if (vigente) setErrorEmpleados(error.message);
      });

    return () => {
      vigente = false;
    };
  }, [permiteGestionar, usuario?.empleado]);

  useEffect(() => {
    let vigente = true;
    getTiposAusencia()
      .then((datos) => {
        if (!vigente) return;
        setTipos(datos);
        setErrorTipos("");
      })
      .catch((error) => {
        if (vigente) setErrorTipos(error.message);
      });
    return () => {
      vigente = false;
    };
  }, []);

  useEffect(() => {
    let vigente = true;
    const filtros =
      !permiteGestionar && usuario?.empleado?.id
        ? { empleado_id: usuario.empleado.id }
        : {};

    consultarResumen(filtros)
      .then(([todos, pendientes, aprobadas, rechazadas]) => {
        if (!vigente) return;
        setResumen({
          total: todos.total,
          pendiente: pendientes.total,
          aprobado: aprobadas.total,
          rechazado: rechazadas.total,
        });
        setErrorResumen("");
      })
      .catch((error) => {
        if (vigente) setErrorResumen(error.message);
      })
      .finally(() => {
        if (vigente) setCargandoResumen(false);
      });

    return () => {
      vigente = false;
    };
  }, [permiteGestionar, usuario?.empleado?.id, actualizacion]);

  useEffect(() => {
    let vigente = true;
    if (!permiteGestionar) return undefined;

    listarAusencias({
      estado_aprobacion: "Pendiente",
      limit: 5,
      offset: 0,
    })
      .then((resultado) => {
        if (!vigente) return;
        setNotificaciones(resultado.items);
        setErrorNotificaciones("");
      })
      .catch((error) => {
        if (vigente) setErrorNotificaciones(error.message);
      })
      .finally(() => {
        if (vigente) setCargandoNotificaciones(false);
      });

    return () => {
      vigente = false;
    };
  }, [permiteGestionar, actualizacion]);

  const empleadosDisponibles =
    empleados.length > 0
      ? empleados
      : usuario?.empleado
        ? [usuario.empleado]
        : [];
  const calcularPorcentaje = (valor) =>
    resumen.total > 0 ? Math.round((valor / resumen.total) * 100) : 0;

  /** Comentario: Cierra el alta y refresca los indicadores y solicitudes. */
  function solicitudCreada() {
    setFormularioAbierto(false);
    setMensaje("Solicitud registrada correctamente.");
    setActualizacion((actual) => actual + 1);
  }

  /** Comentario: Cierra la inspección y actualiza datos después de decidir. */
  function solicitudActualizada(texto) {
    setAusenciaInspeccionada(null);
    setMensaje(texto);
    setActualizacion((actual) => actual + 1);
  }

  /** Comentario: Descarga el archivo PDF de la solicitud seleccionada. */
  async function descargarPdf(ausencia) {
    setErrorPdf("");
    try {
      const url = await obtenerUrlPdf(ausencia.id);
      const enlace = document.createElement("a");
      enlace.href = url;
      enlace.download = `justificativo_${ausencia.id}.pdf`;
      document.body.appendChild(enlace);
      enlace.click();
      enlace.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
    } catch (error) {
      setErrorPdf(error.message);
    }
  }

  return (
    <JustificativosShell
      usuario={usuario}
      notificaciones={notificaciones}
      errorNotificaciones={errorNotificaciones}
      cargandoNotificaciones={cargandoNotificaciones}
      onNuevaSolicitud={() => setFormularioAbierto(true)}
      onAbrirNotificacion={setAusenciaInspeccionada}
    >
      <main id="view-permisos" className="justificativos-page">
        <header className="justificativos-header">
          <div>
            <h1>Permisos y Justificativos</h1>
            <p>
              Gestión institucional de reposos médicos, permisos personales y
              validación documental de soportes.
            </p>
          </div>
        </header>

        {mensaje && (
          <div className="justificativos-alerta justificativos-alerta--exito" role="status">
            {mensaje}
            <button type="button" onClick={() => setMensaje("")} aria-label="Cerrar aviso">
              <JustificativosIcon nombre="cerrar" size={15} />
            </button>
          </div>
        )}
        {errorEmpleados && permiteGestionar && (
          <p className="justificativos-aviso" role="status">
            No se pudo cargar el listado general de empleados. El formulario
            seguirá disponible con el empleado asociado a su sesión.
          </p>
        )}
        {errorPdf && (
          <p className="justificativos-alerta justificativos-alerta--error" role="alert">
            {errorPdf}
          </p>
        )}

        <section className="justificativos-kpis" aria-label="Resumen de solicitudes">
          <TarjetaIndicador
            etiqueta="Total Solicitudes"
            valor={cargandoResumen ? "—" : resumen.total}
            descripcion="Registros en sistema"
            icono="carpeta"
            color="total"
            porcentaje={100}
          />
          <TarjetaIndicador
            etiqueta="Pendientes de Revisión"
            valor={cargandoResumen ? "—" : resumen.pendiente}
            descripcion="Requiere validación"
            icono="pendiente"
            color="pendiente"
            porcentaje={calcularPorcentaje(resumen.pendiente)}
          />
          <TarjetaIndicador
            etiqueta="Aprobadas"
            valor={cargandoResumen ? "—" : resumen.aprobado}
            descripcion="Autorizadas"
            icono="aprobado"
            color="aprobado"
            porcentaje={calcularPorcentaje(resumen.aprobado)}
          />
          <TarjetaIndicador
            etiqueta="Rechazadas"
            valor={cargandoResumen ? "—" : resumen.rechazado}
            descripcion="No conformes"
            icono="rechazado"
            color="rechazado"
            porcentaje={calcularPorcentaje(resumen.rechazado)}
          />
        </section>

        {errorResumen && (
          <p className="justificativos-alerta justificativos-alerta--error" role="alert">
            No se pudo actualizar el resumen: {errorResumen}
          </p>
        )}

        <AusenciasTable
          usuario={usuario}
          empleados={empleadosDisponibles}
          tipos={tipos}
          permiteGestionar={permiteGestionar}
          actualizacion={actualizacion}
          onInspeccionar={setAusenciaInspeccionada}
          onDescargarPdf={descargarPdf}
        />

        <SolicitudAusenciaForm
          abierto={formularioAbierto}
          usuario={usuario}
          empleados={empleadosDisponibles}
          tipos={tipos}
          errorTipos={errorTipos}
          errorEmpleados={errorEmpleados}
          permiteSeleccionarEmpleado={permiteGestionar}
          onCerrar={() => setFormularioAbierto(false)}
          onCreada={solicitudCreada}
        />

        <InspeccionAusenciaModal
          ausencia={ausenciaInspeccionada}
          usuario={usuario}
          empleados={empleadosDisponibles}
          tipos={tipos}
          permiteGestionar={permiteGestionar}
          onCerrar={() => setAusenciaInspeccionada(null)}
          onActualizada={solicitudActualizada}
        />
      </main>
    </JustificativosShell>
  );
}
