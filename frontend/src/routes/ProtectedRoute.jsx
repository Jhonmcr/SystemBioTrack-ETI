import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export function ProtectedRoute({ rolesPermitidos }) {
  const { usuario, cargando } = useAuth();

  if (cargando) {
    return <div style={{ padding: "2rem", textAlign: "center" }}>Verificando sesión...</div>;
  }

  if (!usuario) {
    return <Navigate to="/login" replace />;
  }

  if (rolesPermitidos && !rolesPermitidos.includes(usuario.nombre_rol)) {
    return <Navigate to="/no-autorizado" replace />;
  }

  return <Outlet />;
}