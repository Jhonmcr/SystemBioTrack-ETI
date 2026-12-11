import { apiFetch } from "../../../services/api";

export function loginRequest(cedula, contrasena) {
  return apiFetch("/auth/login", {
    method: "POST",
    body: JSON.stringify({ cedula, contrasena }),
  });
}

export function getMeRequest() {
  return apiFetch("/auth/me");
}