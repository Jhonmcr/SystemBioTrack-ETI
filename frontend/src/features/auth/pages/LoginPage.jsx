import { useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { useAuth } from "../../../context/useAuth";

export function LoginPage() {
  const [cedula, setCedula] = useState("");
  const [contrasena, setContrasena] = useState("");
  const [error, setError] = useState("");
  const [enviando, setEnviando] = useState(false);

  const { usuario, login } = useAuth();
  const navigate = useNavigate();

  if (usuario) {
    return <Navigate to="/dashboard" replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setEnviando(true);

    try {
      await login(cedula, contrasena);
      navigate("/dashboard");
    } catch (err) {
      setError(err.message);
    } finally {
      setEnviando(false);
    }
  };

  return (
    <div style={{ maxWidth: "400px", margin: "5rem auto", padding: "2rem", border: "1px solid #ddd", borderRadius: "8px" }}>
      <h2 style={{ marginBottom: "0.25rem" }}>SystemBioTrack - ETI</h2>
      <p style={{ color: "#555", marginBottom: "1.5rem" }}>Control de Asistencia Biométrica</p>

      <form onSubmit={handleSubmit}>
        <div style={{ marginBottom: "1rem" }}>
          <label htmlFor="cedula" style={{ display: "block", marginBottom: "0.4rem" }}>
            Cédula
          </label>
          <input
            id="cedula"
            type="text"
            inputMode="numeric"
            pattern="[0-9]+"
            required
            value={cedula}
            onChange={(e) => setCedula(e.target.value)}
            placeholder="Ej. 12345678"
            style={{ width: "100%", padding: "0.6rem", boxSizing: "border-box" }}
          />
        </div>

        <div style={{ marginBottom: "1rem" }}>
          <label htmlFor="contrasena" style={{ display: "block", marginBottom: "0.4rem" }}>
            Contraseña
          </label>
          <input
            id="contrasena"
            type="password"
            required
            value={contrasena}
            onChange={(e) => setContrasena(e.target.value)}
            placeholder="••••••••"
            style={{ width: "100%", padding: "0.6rem", boxSizing: "border-box" }}
          />
        </div>

        {error && (
          <div style={{ color: "#b91c1c", backgroundColor: "#fee2e2", padding: "0.6rem", borderRadius: "8px", marginBottom: "1rem" }}>
            {error}
          </div>
        )}

        <button
          type="submit"
          disabled={enviando}
          style={{ width: "100%", padding: "0.75rem", cursor: enviando ? "not-allowed" : "pointer" }}
        >
          {enviando ? "Iniciando sesión..." : "Ingresar"}
        </button>
      </form>
    </div>
  );
}