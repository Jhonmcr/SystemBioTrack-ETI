const API_BASE_URL = (
  import.meta.env.VITE_API_URL || "/api/v1"
).replace(/\/$/, "");

export async function apiFetch(endpoint, options = {}) {
  const token = localStorage.getItem("sbt_token");

  const headers = {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers,
  };

  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...options,
    headers,
  });

  const responseText = await response.text();
  let data = null;
  if (responseText) {
    try {
      data = JSON.parse(responseText);
    } catch {
      if (/^<(?:!doctype\s+html|html)\b/i.test(responseText.trim())) {
        throw new Error(
          "El servidor devolvió HTML en lugar de JSON. Verifica que FastAPI esté disponible en http://127.0.0.1:8000.",
        );
      }
      throw new Error("La API devolvió una respuesta que no es JSON válido.");
    }
  }

  if (!response.ok) {
    if (response.status === 401 && endpoint !== "/auth/login") {
      localStorage.removeItem("sbt_token");
      window.location.href = "/login";
    }
    throw new Error(
      data?.detail || `Error HTTP ${response.status} en la comunicación con el servidor`,
    );
  }

  return data;
}