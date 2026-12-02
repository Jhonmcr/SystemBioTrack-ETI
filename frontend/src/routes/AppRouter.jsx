import { BrowserRouter, Link, Navigate, Route, Routes } from "react-router-dom";
import { ProtectedRoute } from "./ProtectedRoute";
import { LoginPage } from "../features/auth/pages/LoginPage";
import DashboardPage from "../features/dashboard/pages/DashboardPage";

export function AppRouter() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<LoginPage />} />

        {/* Rutas protegidas generales */}
        <Route element={<ProtectedRoute />}>
          <Route path="/dashboard" element={<DashboardPage />} />
        </Route>

        {/* Rutas exclusivas por rol */}
        <Route element={<ProtectedRoute rolesPermitidos={["Superadmin", "Administrador"]} />}>
          <Route
            path="/personal"
            element={
              <div style={{ padding: "2rem" }}>
                <h3>Módulo Personal y Usuarios (Solo Superadmin y Administrador)</h3>
                <Link to="/dashboard">← Volver</Link>
              </div>
            }
          />
        </Route>

        <Route
          path="/no-autorizado"
          element={
            <div style={{ padding: "2rem" }}>
              <h3>403 - No tienes permisos para acceder a esta sección.</h3>
              <Link to="/dashboard">← Volver</Link>
            </div>
          }
        />

        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </BrowserRouter>
  );
}