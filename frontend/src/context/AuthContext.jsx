import { useEffect, useState } from "react";
import { AuthContext } from "./authContext.js";
import { apiFetch } from "../services/api";

export function AuthProvider({ children }) {
  const [usuario, setUsuario] = useState(null);
  const [cargando, setCargando] = useState(true);

  useEffect(() => {
    const verificarSesion = async () => {
      const token = localStorage.getItem("sbt_token");
      if (!token) {
        setCargando(false);
        return;
      }
      try {
        const perfil = await apiFetch("/auth/me");
        setUsuario(perfil);
      } catch {
        localStorage.removeItem("sbt_token");
        setUsuario(null);
      } finally {
        setCargando(false);
      }
    };

    verificarSesion();
  }, []);

  const login = async (cedula, contrasena) => {
    const data = await apiFetch("/auth/login", {
      method: "POST",
      body: JSON.stringify({ cedula, contrasena }),
    });
    localStorage.setItem("sbt_token", data.access_token);
    setUsuario(data.usuario);
    return data.usuario;
  };

  const logout = () => {
    localStorage.removeItem("sbt_token");
    setUsuario(null);
  };

  return (
    <AuthContext.Provider value={{ usuario, cargando, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}