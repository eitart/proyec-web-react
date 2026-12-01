import { useState, useEffect } from "react";

const API = "http://localhost:3001/api";

export default function Perfil({ usuario, onSalir }) {
  // 1. ESTADOS
  const [empleado, setEmpleado] = useState(null);
  const [resumen, setResumen] = useState({ cantidad: 0, total: 0 });

  // 2. CARGAR DATOS AL ABRIR LA PANTALLA
  async function cargarPerfil() {
    const res = await fetch(`${API}/perfil/${usuario.idEmpleado}`);
    if (!res.ok) {
      onSalir();
      return;
    }
    const datos = await res.json();
    setEmpleado(datos.empleado);
    setResumen(datos.resumen);
  }

  useEffect(() => {
    cargarPerfil();
  }, []);

  // Mientras el servidor responde, mostramos un mensaje simple
  if (!empleado) {
    return <p className="texto-gris">Cargando perfil...</p>;
  }

  const iniciales = empleado.nombre.slice(0, 2).toUpperCase();

  // 3. INTERFAZ VISUAL
  return (
    <div>
      <div className="bloque-titulo">
        <p className="etiqueta-superior">Mi cuenta</p>
        <h1 className="titulo-pagina">Perfil de usuario</h1>
      </div>

      <div className="grilla-perfil">
        <section className="tarjeta">
          <div className="encabezado-usuario">
            <div className="avatar-iniciales">{iniciales}</div>
            <div>
              <h2>
                {empleado.nombre} {empleado.apellidoP}
              </h2>
              <p className="texto-gris">Empleado #{empleado.idEmpleado}</p>
            </div>
          </div>

          <div className="grilla-2">
            <div>
              <p className="texto-gris">CI / Usuario</p>
              <p><strong>{empleado.CI}</strong></p>
            </div>
            <div>
              <p className="texto-gris">Nombres</p>
              <p><strong>{empleado.nombre}</strong></p>
            </div>
            <div>
              <p className="texto-gris">Apellido paterno</p>
              <p><strong>{empleado.apellidoP}</strong></p>
            </div>
            <div>
              <p className="texto-gris">Apellido materno</p>
              <p><strong>{empleado.apellidoM || "Sin registrar"}</strong></p>
            </div>
            <div>
              <p className="texto-gris">Dirección</p>
              <p><strong>{empleado.direcciones || "Sin registrar"}</strong></p>
            </div>
            <div>
              <p className="texto-gris">Salario</p>
              <p><strong>Bs {empleado.salario.toFixed(2)}</strong></p>
            </div>
          </div>

          <div className="acciones-fila">
            <button className="btn-marca" onClick={onSalir}>
              Cerrar sesión
            </button>
          </div>
        </section>

        <div>
          <section className="tarjeta">
            <p className="texto-gris">Mis ventas registradas</p>
            <p className="precio-grande">{resumen.cantidad}</p>
          </section>

          <section className="tarjeta">
            <p className="texto-gris">Total vendido</p>
            <p className="precio-grande">Bs {resumen.total.toFixed(2)}</p>
          </section>
        </div>
      </div>
    </div>
  );
}
