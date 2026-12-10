// SUMMARY: Proporciona la navegación, sesión, notificaciones y tema del Módulo 4.
import { useEffect, useRef, useState } from "react";
import { NavLink } from "react-router-dom";
import { LogoutButton } from "../../../components/LogoutButton";
import JustificativosIcon from "./JustificativosIcon";

const NAVEGACION = [
  { etiqueta: "Dashboard y Reportes", icono: "dashboard", ruta: "/dashboard" },
  { etiqueta: "Usuarios y Roles", icono: "usuarios", ruta: null },
  { etiqueta: "Biométrico", icono: "biometrico", ruta: null },
  { etiqueta: "Personal y Horarios", icono: "personal", ruta: "/personal" },
  {
    etiqueta: "Permisos y Justificativos",
    icono: "justificativos",
    ruta: "/justificativos",
  },
];

/** Comentario: Calcula las iniciales visibles para una persona autenticada. */
function obtenerIniciales(nombre) {
  return (
    nombre
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((parte) => parte[0])
      .join("")
      .toUpperCase() || "U"
  );
}

/** Comentario: Presenta el marco institucional sin alterar otros módulos. */
export default function JustificativosShell({
  usuario,
  notificaciones,
  errorNotificaciones,
  cargandoNotificaciones,
  onNuevaSolicitud,
  onAbrirNotificacion,
  children,
}) {
  const [sidebarColapsado, setSidebarColapsado] = useState(false);
  const [modoOscuro, setModoOscuro] = useState(() => {
    try {
      return localStorage.getItem("sbt_tema") !== "claro";
    } catch {
      return true;
    }
  });
  const [menuAbierto, setMenuAbierto] = useState(null);
  const [idsLeidos, setIdsLeidos] = useState(() => {
    try {
      const guardados = localStorage.getItem(
        `sbt_notificaciones_leidas_${usuario?.id || usuario?.correo || "sesion"}`,
      );
      return guardados ? JSON.parse(guardados) : [];
    } catch {
      return [];
    }
  });
  const notificacionesRef = useRef(null);
  const perfilRef = useRef(null);
  const nombreEmpleado = [
    usuario?.empleado?.nombre,
    usuario?.empleado?.apellido,
  ]
    .filter(Boolean)
    .join(" ");
  const nombreUsuario = nombreEmpleado || usuario?.correo || "Usuario";
  const rolUsuario = usuario?.nombre_rol || "Sin rol";
  const claveNotificaciones = `sbt_notificaciones_leidas_${usuario?.id || usuario?.correo || "sesion"}`;
  const noLeidas = notificaciones.filter(
    (notificacion) => !idsLeidos.includes(notificacion.id),
  ).length;

  useEffect(() => {
    document.documentElement.classList.toggle("dark", modoOscuro);
    try {
      localStorage.setItem("sbt_tema", modoOscuro ? "oscuro" : "claro");
    } catch {
      // El tema sigue funcionando aunque el navegador no permita persistirlo.
    }
  }, [modoOscuro]);

  useEffect(() => {
    function cerrarMenuFuera(evento) {
      if (
        !notificacionesRef.current?.contains(evento.target) &&
        !perfilRef.current?.contains(evento.target)
      ) {
        setMenuAbierto(null);
      }
    }

    document.addEventListener("pointerdown", cerrarMenuFuera);
    return () => document.removeEventListener("pointerdown", cerrarMenuFuera);
  }, []);

  /** Comentario: Registra la lectura local para el contador de notificaciones. */
  function marcarComoLeida(id) {
    const siguientes = [...new Set([...idsLeidos, id])];
    setIdsLeidos(siguientes);
    localStorage.setItem(claveNotificaciones, JSON.stringify(siguientes));
  }

  /** Comentario: Marca las solicitudes mostradas como revisadas en este navegador. */
  function marcarTodasComoLeidas() {
    const siguientes = [
      ...new Set([
        ...idsLeidos,
        ...notificaciones.map((notificacion) => notificacion.id),
      ]),
    ];
    setIdsLeidos(siguientes);
    localStorage.setItem(claveNotificaciones, JSON.stringify(siguientes));
  }

  /** Comentario: Alterna el tema oscuro y claro del documento. */
  function alternarTema() {
    setModoOscuro((actual) => !actual);
  }

  /** Comentario: Abre la solicitud seleccionada desde el menú de notificaciones. */
  function abrirNotificacion(notificacion) {
    marcarComoLeida(notificacion.id);
    setMenuAbierto(null);
    onAbrirNotificacion(notificacion);
  }

  return (
    <div
      className={`justificativos-shell${sidebarColapsado ? " sidebar-colapsado" : ""}`}
    >
      <aside
        id="main-sidebar"
        className={`justificativos-sidebar bg-sidebar-dark text-dark-text ${
          sidebarColapsado ? "is-collapsed w-[68px]" : "w-64"
        }`}
      >
        <div className="justificativos-marca">
          <span className="justificativos-marca-icono bg-primary">
            <JustificativosIcon nombre="biometrico" size={23} />
          </span>
          {!sidebarColapsado && (
            <span className="justificativos-marca-texto">
              <strong>ETI-Leonardo-Infante</strong>
              <small>PORTAL BIOMÉTRICO</small>
            </span>
          )}
        </div>

        <nav className="justificativos-navegacion" aria-label="Módulos">
          <span className="justificativos-nav-seccion">
            {!sidebarColapsado && "MENÚ PRINCIPAL"}
          </span>
          {NAVEGACION.map((item) =>
            item.ruta ? (
              <NavLink
                key={item.etiqueta}
                to={item.ruta}
                end
                title={sidebarColapsado ? item.etiqueta : undefined}
                className={({ isActive }) =>
                  `justificativos-nav-item ${
                    isActive
                      ? "is-active bg-sidebar-active text-sidebar-accent"
                      : ""
                  }`
                }
              >
                <span className="justificativos-nav-activo" />
                <JustificativosIcon nombre={item.icono} size={20} />
                {!sidebarColapsado && <span>{item.etiqueta}</span>}
              </NavLink>
            ) : (
              <button
                key={item.etiqueta}
                className="justificativos-nav-item justificativos-nav-no-disponible"
                type="button"
                title={`${item.etiqueta}: ruta no disponible en esta versión`}
                disabled
              >
                <span className="justificativos-nav-activo" />
                <JustificativosIcon nombre={item.icono} size={20} />
                {!sidebarColapsado && <span>{item.etiqueta}</span>}
              </button>
            ),
          )}
        </nav>

        <section
          className="justificativos-sesion"
          aria-label="Usuario autenticado"
          title={sidebarColapsado ? `${nombreUsuario} — ${rolUsuario}` : undefined}
        >
          <span className="justificativos-sesion-avatar">
            {obtenerIniciales(nombreUsuario)}
            <i />
          </span>
          {!sidebarColapsado && (
            <span className="justificativos-sesion-datos">
              <strong>{nombreUsuario}</strong>
              <small>{rolUsuario}</small>
            </span>
          )}
        </section>
      </aside>

      <div className="justificativos-contenido">
        <header className="justificativos-topbar dark:bg-dark-card dark:border-dark-border">
          <div className="justificativos-topbar-izquierda">
            <button
              className="justificativos-topbar-icono"
              type="button"
              title={sidebarColapsado ? "Expandir menú" : "Colapsar menú"}
              aria-label={sidebarColapsado ? "Expandir menú" : "Colapsar menú"}
              aria-expanded={!sidebarColapsado}
              onClick={() => setSidebarColapsado((actual) => !actual)}
            >
              <JustificativosIcon nombre="dock_to_right" size={20} />
            </button>
            <span className="justificativos-topbar-separador" />
            <span className="justificativos-breadcrumb">
              <span>Módulo 4:</span> Permisos y Justificativos
            </span>
          </div>

          <div className="justificativos-topbar-acciones">
            <button
              className="justificativos-boton-nueva"
              type="button"
              onClick={onNuevaSolicitud}
            >
              <JustificativosIcon nombre="agregar" size={17} />
              <span> Nueva Solicitud</span>
            </button>
            <span className="justificativos-rol-badge">Rol: {rolUsuario}</span>

            <button
              className="justificativos-topbar-icono"
              type="button"
              title={modoOscuro ? "Cambiar a modo claro" : "Cambiar a modo oscuro"}
              aria-label={
                modoOscuro ? "Cambiar a modo claro" : "Cambiar a modo oscuro"
              }
              onClick={alternarTema}
            >
              <JustificativosIcon
                nombre={modoOscuro ? "light_mode" : "dark_mode"}
                size={20}
              />
            </button>

            <div className="justificativos-menu-ancla" ref={notificacionesRef}>
              <button
                className="justificativos-topbar-icono justificativos-notificaciones-boton"
                type="button"
                title="Notificaciones"
                aria-label={`Notificaciones${noLeidas ? `: ${noLeidas} sin leer` : ""}`}
                aria-haspopup="menu"
                aria-expanded={menuAbierto === "notificaciones"}
                onClick={() =>
                  setMenuAbierto((actual) =>
                    actual === "notificaciones" ? null : "notificaciones",
                  )
                }
              >
                <JustificativosIcon nombre="notifications" size={20} />
                {noLeidas > 0 && (
                  <span className="justificativos-notificaciones-badge">
                    {noLeidas > 9 ? "9+" : noLeidas}
                  </span>
                )}
              </button>
              {menuAbierto === "notificaciones" && (
                <div
                  className="justificativos-dropdown justificativos-dropdown-notificaciones dark:bg-dark-card dark:border-dark-border"
                  role="menu"
                >
                  <div className="justificativos-dropdown-cabecera">
                    <strong>Notificaciones</strong>
                    <button
                      type="button"
                      disabled={noLeidas === 0}
                      onClick={marcarTodasComoLeidas}
                    >
                      Marcar leídas
                    </button>
                  </div>
                  {errorNotificaciones ? (
                    <p className="justificativos-dropdown-vacio" role="alert">
                      No se pudieron cargar las notificaciones:{" "}
                      {errorNotificaciones}
                    </p>
                  ) : cargandoNotificaciones ? (
                    <p className="justificativos-dropdown-vacio">
                      Cargando solicitudes pendientes...
                    </p>
                  ) : notificaciones.length === 0 ? (
                    <p className="justificativos-dropdown-vacio">
                      No hay solicitudes pendientes de revisión.
                    </p>
                  ) : (
                    notificaciones.map((notificacion) => (
                      <button
                        key={notificacion.id}
                        className={`justificativos-notificacion ${
                          !idsLeidos.includes(notificacion.id)
                            ? "is-no-leida"
                            : ""
                        }`}
                        type="button"
                        role="menuitem"
                        onClick={() => abrirNotificacion(notificacion)}
                      >
                        <span className="justificativos-notificacion-icono">
                          <JustificativosIcon nombre="inspeccion" size={17} />
                        </span>
                        <span className="justificativos-notificacion-datos">
                          <strong>
                            Solicitud #AUS-
                            {String(notificacion.id).padStart(4, "0")}
                          </strong>
                          <small>Requiere revisión de justificativo</small>
                        </span>
                        {!idsLeidos.includes(notificacion.id) && <i />}
                      </button>
                    ))
                  )}
                  <div className="justificativos-dropdown-pie">
                    {notificaciones.length} solicitud
                    {notificaciones.length === 1 ? "" : "es"} pendiente
                    {notificaciones.length === 1 ? "" : "s"}
                  </div>
                </div>
              )}
            </div>

            <div className="justificativos-menu-ancla" ref={perfilRef}>
              <button
                className="justificativos-perfil-boton"
                type="button"
                aria-label={`Perfil de ${nombreUsuario}`}
                aria-haspopup="menu"
                aria-expanded={menuAbierto === "perfil"}
                onClick={() =>
                  setMenuAbierto((actual) =>
                    actual === "perfil" ? null : "perfil",
                  )
                }
              >
                <span className="justificativos-perfil-avatar">
                  {obtenerIniciales(nombreUsuario)}
                </span>
                <span className="justificativos-perfil-nombre">
                  {nombreUsuario}
                </span>
                <JustificativosIcon nombre="desplegar" size={17} />
              </button>
              {menuAbierto === "perfil" && (
                <div
                  className="justificativos-dropdown justificativos-dropdown-perfil dark:bg-dark-card dark:border-dark-border"
                  role="menu"
                >
                  <div className="justificativos-perfil-resumen">
                    <strong>{nombreUsuario}</strong>
                    <small>{usuario?.correo || "Correo no disponible"}</small>
                    <span>Rol: {rolUsuario}</span>
                  </div>
                  <LogoutButton
                    className="justificativos-perfil-salir"
                  >
                    <JustificativosIcon nombre="salir" size={17} />
                    Cerrar Sesión
                  </LogoutButton>
                </div>
              )}
            </div>
          </div>
        </header>

        {children}
      </div>
    </div>
  );
}
