// SUMMARY: Renderiza los iconos Material Symbols usados por la vista de permisos.
const ICONOS = {
  carpeta: "folder_open",
  pendiente: "pending_actions",
  aprobado: "check_circle",
  rechazado: "cancel",
  buscar: "search",
  calendario: "calendar_month",
  limpiar: "filter_alt_off",
  ojo: "visibility",
  pdf: "picture_as_pdf",
  anterior: "chevron_left",
  siguiente: "chevron_right",
  cerrar: "close",
  inspeccion: "assignment",
  subir: "upload_file",
  descargar: "download",
  agregar: "add",
  correcto: "check",
  dock_to_right: "dock_to_right",
  dashboard: "space_dashboard",
  usuarios: "manage_accounts",
  biometrico: "fingerprint",
  personal: "groups",
  justificativos: "event_note",
  notifications: "notifications",
  light_mode: "light_mode",
  dark_mode: "dark_mode",
  desplegar: "keyboard_arrow_down",
  salir: "logout",
};

/** Comentario: Devuelve el icono tipográfico indicado con tamaño configurable. */
export default function JustificativosIcon({
  nombre,
  size = 18,
  className = "",
}) {
  return (
    <span
      aria-hidden="true"
      className={`material-symbols-outlined ${className}`}
      style={{ fontSize: size }}
    >
      {ICONOS[nombre] || "help"}
    </span>
  );
}
