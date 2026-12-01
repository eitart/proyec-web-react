import { useState } from "react";
import Login from "./components/Login.jsx";
import Perfil from "./components/Perfil.jsx";
import Productos from "./components/Productos.jsx";
import Ventas from "./components/Ventas.jsx";
import Clientes from "./components/Clientes.jsx";
import Proveedores from "./components/Proveedores.jsx";
import Admin from "./components/Admin.jsx";

// Si el navegador ya tenía una sesión guardada, la leemos antes de arrancar
const sesionInicial = JSON.parse(
  localStorage.getItem("electrostore_usuario") || "null"
);

export default function App() {
  // 1. ESTADOS GLOBALES DE LA APLICACIÓN
  const [usuario, setUsuario] = useState(sesionInicial);
  const [pagina, setPagina] = useState("perfil");
  const [aviso, setAviso] = useState(null);

  // 2. FUNCIONES PARA MANEJAR SESIÓN Y NAVEGACIÓN
  function mostrarAviso(texto, tipo = "exito") {
    setAviso({ texto, tipo });
  }

  function iniciarSesion(datosEmpleado) {
    localStorage.setItem("electrostore_usuario", JSON.stringify(datosEmpleado));
    setUsuario(datosEmpleado);
    setPagina("perfil");
    setAviso(null);
  }

  function cerrarSesion() {
    localStorage.removeItem("electrostore_usuario");
    setUsuario(null);
    setPagina("perfil");
    setAviso(null);
  }

  function irA(nuevaPagina) {
    setAviso(null);
    setPagina(nuevaPagina);
  }

  // 3. INTERFAZ VISUAL (JSX)
  return (
    <div className="app-layout">
      <header className="encabezado">
        <div className="barra-superior">
          <button className="logo-circulo" onClick={() => irA("perfil")}>
            ES
          </button>

          <div className="acciones-sesion">
            {usuario ? (
              <div className="acciones-sesion">
                <span className="nombre-sesion">{usuario.nombre}</span>
                <button className="btn-salir-top" onClick={cerrarSesion}>
                  CERRAR SESIÓN
                </button>
              </div>
            ) : (
              <span className="nombre-sesion">INICIAR SESIÓN</span>
            )}
          </div>
        </div>

        {usuario && (
          <nav className="barra-nav">
            <span className="marca-titulo">ELECTROSTORE</span>

            <button
              className={pagina === "perfil" ? "link-nav activo" : "link-nav"}
              onClick={() => irA("perfil")}
            >
              Inicio
            </button>
            <button
              className={pagina === "productos" ? "link-nav activo" : "link-nav"}
              onClick={() => irA("productos")}
            >
              Catálogo
            </button>
            <button
              className={pagina === "ventas" ? "link-nav activo" : "link-nav"}
              onClick={() => irA("ventas")}
            >
              Ventas
            </button>
            <button
              className={pagina === "clientes" ? "link-nav activo" : "link-nav"}
              onClick={() => irA("clientes")}
            >
              Clientes
            </button>
            <button
              className={pagina === "proveedores" ? "link-nav activo" : "link-nav"}
              onClick={() => irA("proveedores")}
            >
              Proveedores
            </button>

            <span className="espaciador" />

            {usuario.idEmpleado === 1 && (
              <button
                className={pagina === "admin" ? "link-nav activo" : "link-nav"}
                onClick={() => irA("admin")}
              >
                Administración
              </button>
            )}
          </nav>
        )}
      </header>

      <main className="contenido-principal">
        {aviso && (
          <div
            className={
              aviso.tipo === "error" ? "aviso aviso-error" : "aviso aviso-exito"
            }
          >
            <span>{aviso.texto}</span>
            <button className="cerrar-aviso" onClick={() => setAviso(null)}>
              ✕
            </button>
          </div>
        )}

        {!usuario ? (
          <Login onLogin={iniciarSesion} mostrarAviso={mostrarAviso} />
        ) : (
          <div>
            {pagina === "perfil" && (
              <Perfil usuario={usuario} onSalir={cerrarSesion} />
            )}
            {pagina === "productos" && (
              <Productos mostrarAviso={mostrarAviso} />
            )}
            {pagina === "ventas" && (
              <Ventas usuario={usuario} mostrarAviso={mostrarAviso} />
            )}
            {pagina === "clientes" && <Clientes mostrarAviso={mostrarAviso} />}
            {pagina === "proveedores" && (
              <Proveedores mostrarAviso={mostrarAviso} />
            )}
            {pagina === "admin" && usuario.idEmpleado === 1 && (
              <Admin mostrarAviso={mostrarAviso} />
            )}
          </div>
        )}
      </main>
    </div>
  );
}
