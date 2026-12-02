import { apiFetch } from "../../../services/api";

export function loginRequest(correo, contrasena) {
  return apiFetch("/auth/login", {
    method: "POST",
    body: JSON.stringify({ correo, contrasena }),
  });
}

export function getMeRequest() {
  return apiFetch("/auth/me");
}