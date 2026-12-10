// SUMMARY: Centraliza las consultas y operaciones HTTP de permisos y justificativos.
import { apiFetch } from "../../../services/api";

const API_BASE_URL = (
  import.meta.env.VITE_API_URL || "/api/v1"
).replace(/\/$/, "");

/** Comentario: Convierte las respuestas de error de archivo en mensajes útiles. */
async function obtenerErrorHttp(response) {
  const text = await response.text();
  try {
    const body = JSON.parse(text);
    return new Error(
      typeof body.detail === "string" ? body.detail : response.statusText,
    );
  } catch {
    if (/^<(?:!doctype\s+html|html)\b/i.test(text.trim())) {
      return new Error(
        "El servidor devolvió HTML. Verifica que FastAPI esté disponible en http://127.0.0.1:8000.",
      );
    }
    return new Error(text || response.statusText);
  }
}

/** Comentario: Lee el JSON de una respuesta sin exponer errores de parseo crípticos. */
async function leerJson(response) {
  const text = await response.text();
  try {
    return text ? JSON.parse(text) : null;
  } catch {
    if (/^<(?:!doctype\s+html|html)\b/i.test(text.trim())) {
      throw new Error(
        "El servidor devolvió HTML. Verifica que FastAPI esté disponible en http://127.0.0.1:8000.",
      );
    }
    throw new Error("La API devolvió una respuesta que no es JSON válido.");
  }
}

/**
 * Comentario: Usa el token de sesión en los endpoints que devuelven archivos,
 * ya que el cliente JSON compartido solo procesa respuestas JSON.
 */
async function solicitarArchivo(endpoint) {
  const token = localStorage.getItem("sbt_token");
  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });

  if (!response.ok) {
    if (response.status === 401) {
      localStorage.removeItem("sbt_token");
      window.location.href = "/login";
    }
    throw await obtenerErrorHttp(response);
  }

  return response.blob();
}

/** Comentario: Consulta el catálogo existente de tipos de ausencia. */
export function getTiposAusencia() {
  return apiFetch("/absence-types");
}

/** Comentario: Consulta una página de solicitudes aplicando filtros opcionales. */
export function listarAusencias(filtros = {}) {
  const parametros = new URLSearchParams();
  Object.entries(filtros).forEach(([nombre, valor]) => {
    if (valor !== undefined && valor !== null && valor !== "") {
      parametros.set(nombre, String(valor));
    }
  });
  const query = parametros.toString();
  return apiFetch(`/absences${query ? `?${query}` : ""}`);
}

/**
 * Comentario: Recorre las páginas del backend para que los filtros visuales
 * por nombre, cédula y tipo puedan aplicarse sobre todas las solicitudes.
 */
export async function listarTodasAusencias(filtros = {}) {
  const limite = 100;
  const primeraPagina = await listarAusencias({
    ...filtros,
    limit: limite,
    offset: 0,
  });
  const solicitudes = [...primeraPagina.items];

  for (let offset = solicitudes.length; offset < primeraPagina.total; offset += limite) {
    const pagina = await listarAusencias({
      ...filtros,
      limit: limite,
      offset,
    });
    if (pagina.items.length === 0) break;
    solicitudes.push(...pagina.items);
  }

  return solicitudes;
}

/**
 * Comentario: Envía el formulario multipart; fetch debe generar el boundary
 * automáticamente y por eso no se fija Content-Type.
 */
export async function crearAusencia(datos, archivoPdf) {
  const formulario = new FormData();
  formulario.append("empleado_id", String(datos.empleado_id));
  formulario.append("tipo_ausencia_id", String(datos.tipo_ausencia_id));
  formulario.append("fecha_inicio", datos.fecha_inicio);
  formulario.append("fecha_fin", datos.fecha_fin);
  formulario.append("descripcion", datos.descripcion || "");
  if (archivoPdf) formulario.append("archivo_pdf", archivoPdf);

  const token = localStorage.getItem("sbt_token");
  const response = await fetch(`${API_BASE_URL}/absences`, {
    method: "POST",
    headers: token ? { Authorization: `Bearer ${token}` } : {},
    body: formulario,
  });

  if (!response.ok) {
    if (response.status === 401) {
      localStorage.removeItem("sbt_token");
      window.location.href = "/login";
    }
    throw await obtenerErrorHttp(response);
  }

  return leerJson(response);
}

/** Comentario: Registra la decisión del revisor con el contrato del backend. */
export function decidirAusencia(
  ausenciaId,
  estadoAprobacion,
  aprobadoPorUsuarioId,
) {
  const parametros = new URLSearchParams({
    aprobado_por_usuario_id: String(aprobadoPorUsuarioId),
  });
  return apiFetch(
    `/absences/${ausenciaId}/decision?${parametros.toString()}`,
    {
      method: "PATCH",
      body: JSON.stringify({ estado_aprobacion: estadoAprobacion }),
    },
  );
}

/** Comentario: Descarga el PDF privado desde su endpoint y entrega una URL local. */
export async function obtenerUrlPdf(ausenciaId) {
  const archivo = await solicitarArchivo(`/absences/${ausenciaId}/pdf`);
  return URL.createObjectURL(archivo);
}
