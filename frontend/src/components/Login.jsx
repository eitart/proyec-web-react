import { useState } from "react";

const API = "http://localhost:3001/api";

export default function Login({ onLogin, mostrarAviso }) {
  // 1. ESTADOS DE LOS INPUTS
  const [ci, setCi] = useState("");
  const [password, setPassword] = useState("");

  // 2. ENVIAR DATOS AL SERVIDOR
  async function enviarLogin(e) {
    e.preventDefault();

    const res = await fetch(`${API}/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ci, password }),
    });

    const datos = await res.json();
    if (!res.ok) {
      mostrarAviso(datos.error, "error");
      return;
    }

    onLogin(datos);
  }

  // 3. INTERFAZ VISUAL
  return (
    <div className="grilla-login">
      <section className="hero-banner">
        <p className="etiqueta-superior">Bienvenido a ElectroStore</p>
        <h1 className="titulo-pagina">Todo lo que buscas. En un solo lugar.</h1>
        <p className="texto-gris">
          Inicia sesión para administrar el catálogo, consultar inventario y
          registrar las ventas de la tienda.
        </p>
      </section>

      <section className="tarjeta">
        <p className="etiqueta-superior">Cuenta ElectroStore</p>
        <h2>Iniciar sesión</h2>
        <p className="texto-gris">Accede con tu CI o usuario y contraseña.</p>

        <form onSubmit={enviarLogin}>
          <label>
            CI o usuario
            <input
              type="text"
              value={ci}
              onChange={(e) => setCi(e.target.value)}
              required
            />
          </label>

          <label>
            Contraseña
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </label>

          <button type="submit" className="btn-marca ancho-completo">
            CONTINUAR
          </button>
        </form>
      </section>
    </div>
  );
}
