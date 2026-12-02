const API_BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:8000/api/v1";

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

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    if (response.status === 401 && endpoint !== "/auth/login") {
      localStorage.removeItem("sbt_token");
      window.location.href = "/login";
    }
    throw new Error(data.detail || "Error en la comunicación con el servidor");
  }

  return data;
}