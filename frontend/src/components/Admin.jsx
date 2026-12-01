import { useState, useEffect } from "react";

const API = "http://localhost:3001/api";

export default function Admin({ mostrarAviso }) {
  // 1. ESTADOS
  const [vendedores, setVendedores] = useState([]);

  const [CI, setCI] = useState("");
  const [nombre, setNombre] = useState("");
  const [apellidoP, setApellidoP] = useState("");
  const [apellidoM, setApellidoM] = useState("");
  const [direcciones, setDirecciones] = useState("");
  const [salario, setSalario] = useState("");
  const [password, setPassword] = useState("");

  // 2. FUNCIONES Y CARGA INICIAL
  async function cargarVendedores() {
    const res = await fetch(`${API}/empleados`);
    const lista = await res.json();
    setVendedores(lista);
  }

  useEffect(() => {
    cargarVendedores();
  }, []);

  function limpiarFormulario() {
    setCI("");
    setNombre("");
    setApellidoP("");
    setApellidoM("");
    setDirecciones("");
    setSalario("");
    setPassword("");
  }

  async function registrarVendedor(e) {
    e.preventDefault();

    const res = await fetch(`${API}/empleados`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        CI,
        nombre,
        apellidoP,
        apellidoM,
        direcciones,
        salario: Number(salario),
        password,
      }),
    });

    const datos = await res.json();
    if (!res.ok) {
      mostrarAviso(datos.error, "error");
      return;
    }

    mostrarAviso("Vendedor registrado.", "exito");
    limpiarFormulario();
    cargarVendedores();
  }

  // 3. INTERFAZ VISUAL
  return (
    <div>
      <div className="bloque-titulo">
        <p className="etiqueta-superior">Panel de administración</p>
        <h1 className="titulo-pagina">Vendedores</h1>
        <p className="texto-gris">Añade nuevos vendedores y consulta sus datos.</p>
      </div>

      <section className="tarjeta">
        <h2>Añadir vendedor</h2>

        <form onSubmit={registrarVendedor}>
          <div className="grilla-2">
            <label>
              CI (será su usuario) *
              <input value={CI} onChange={(e) => setCI(e.target.value)} required />
            </label>
            <label>
              Nombres *
              <input value={nombre} onChange={(e) => setNombre(e.target.value)} required />
            </label>
            <label>
              Apellido paterno *
              <input value={apellidoP} onChange={(e) => setApellidoP(e.target.value)} required />
            </label>
            <label>
              Apellido materno
              <input value={apellidoM} onChange={(e) => setApellidoM(e.target.value)} />
            </label>
            <label>
              Salario en Bs *
              <input
                type="number"
                min="0"
                step="0.01"
                value={salario}
                onChange={(e) => setSalario(e.target.value)}
                required
              />
            </label>
            <label>
              Contraseña (mín. 8 caracteres) *
              <input
                type="password"
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </label>
          </div>

          <label>
            Dirección
            <input value={direcciones} onChange={(e) => setDirecciones(e.target.value)} />
          </label>

          <div className="acciones-fila">
            <button type="submit" className="btn-marca">
              Agregar vendedor
            </button>
            <button type="button" className="btn-borde" onClick={limpiarFormulario}>
              Limpiar formulario
            </button>
          </div>
        </form>
      </section>

      <section className="tarjeta">
        <div className="fila-entre">
          <h2>Vendedores registrados</h2>
          <span className="insignia insignia-hecho">
            {vendedores.length} vendedores
          </span>
        </div>

        <div className="tabla-scroll">
          <table>
            <thead>
              <tr>
                <th>ID</th>
                <th>CI</th>
                <th>Vendedor</th>
                <th>Dirección</th>
                <th>Salario</th>
              </tr>
            </thead>
            <tbody>
              {vendedores.map((v) => (
                <tr key={v.idEmpleado}>
                  <td>#{v.idEmpleado}</td>
                  <td>{v.CI}</td>
                  <td>
                    {v.nombre} {v.apellidoP} {v.apellidoM}
                  </td>
                  <td>{v.direcciones || "Sin registrar"}</td>
                  <td>Bs {v.salario.toFixed(2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
