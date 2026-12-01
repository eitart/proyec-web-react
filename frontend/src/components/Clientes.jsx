import { useState, useEffect } from "react";

const API = "http://localhost:3001/api";

export default function Clientes({ mostrarAviso }) {
  // 1. ESTADOS
  const [clientes, setClientes] = useState([]);
  const [historial, setHistorial] = useState([]);
  const [buscar, setBuscar] = useState("");
  const [mostrarForm, setMostrarForm] = useState(false);

  const [CI, setCI] = useState("");
  const [nombres, setNombres] = useState("");
  const [apellidos, setApellidos] = useState("");
  const [telefono, setTelefono] = useState("");
  const [direccion, setDireccion] = useState("");
  const [email, setEmail] = useState("");

  // 2. FUNCIONES Y CARGA INICIAL
  async function cargarClientes(textoBuscar) {
    const res = await fetch(`${API}/clientes?buscar=${textoBuscar}`);
    const datos = await res.json();
    setClientes(datos.clientes);
    setHistorial(datos.historial);
  }

  useEffect(() => {
    cargarClientes("");
  }, []);

  async function guardarCliente(e) {
    e.preventDefault();

    const res = await fetch(`${API}/clientes`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ CI, nombres, apellidos, telefono, direccion, email }),
    });

    const datos = await res.json();
    if (!res.ok) {
      mostrarAviso(datos.error, "error");
      return;
    }

    mostrarAviso("Cliente registrado.", "exito");
    setCI("");
    setNombres("");
    setApellidos("");
    setTelefono("");
    setDireccion("");
    setEmail("");
    setMostrarForm(false);
    cargarClientes(buscar);
  }

  // 3. INTERFAZ VISUAL
  return (
    <div>
      <div className="fila-entre">
        <div>
          <h1 className="titulo-pagina">Usuarios / Clientes</h1>
          <p className="texto-gris">
            Datos de los clientes e historial de compras. El CI es el ID del cliente.
          </p>
        </div>

        <button
          className="btn-marca"
          onClick={() => setMostrarForm(!mostrarForm)}
        >
          {mostrarForm ? "Cerrar formulario" : "＋ Registrar cliente"}
        </button>
      </div>

      {mostrarForm && (
        <form className="tarjeta" onSubmit={guardarCliente}>
          <h3>Nuevo cliente</h3>

          <div className="grilla-3">
            <label>
              CI / ID del cliente *
              <input value={CI} onChange={(e) => setCI(e.target.value)} required />
            </label>
            <label>
              Nombres *
              <input value={nombres} onChange={(e) => setNombres(e.target.value)} required />
            </label>
            <label>
              Apellidos *
              <input value={apellidos} onChange={(e) => setApellidos(e.target.value)} required />
            </label>
            <label>
              Teléfono *
              <input value={telefono} onChange={(e) => setTelefono(e.target.value)} required />
            </label>
            <label>
              Dirección
              <input value={direccion} onChange={(e) => setDireccion(e.target.value)} />
            </label>
            <label>
              Correo electrónico *
              <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
            </label>
          </div>

          <button type="submit" className="btn-marca">
            Guardar cliente
          </button>
        </form>
      )}

      <form
        className="tarjeta"
        onSubmit={(e) => {
          e.preventDefault();
          cargarClientes(buscar);
        }}
      >
        <label>
          Buscar por CI o nombre del cliente
          <input
            placeholder="Escribe aquí..."
            value={buscar}
            onChange={(e) => setBuscar(e.target.value)}
          />
        </label>

        <div className="acciones-fila">
          <button type="submit" className="btn-marca">
            Buscar
          </button>
          <button
            type="button"
            className="btn-borde"
            onClick={() => {
              setBuscar("");
              cargarClientes("");
            }}
          >
            Limpiar
          </button>
        </div>
      </form>

      {clientes.map((c) => {
        const compras = historial.filter((v) => v.CI === c.CI);
        const iniciales = (c.nombres[0] + c.apellidos[0]).toUpperCase();

        return (
          <section key={c.CI} className="tarjeta">
            <div className="encabezado-usuario">
              <div className="avatar-iniciales">{iniciales}</div>
              <div>
                <h2>
                  {c.nombres} {c.apellidos}
                </h2>
                <p className="texto-gris">Cliente · CI {c.CI}</p>
              </div>
            </div>

            <div className="grilla-3">
              <div>
                <span className="texto-gris">Teléfono</span>
                <div><strong>{c.telefono}</strong></div>
              </div>
              <div>
                <span className="texto-gris">Dirección</span>
                <div><strong>{c.direccion || "Sin registrar"}</strong></div>
              </div>
              <div>
                <span className="texto-gris">Correo electrónico</span>
                <div><strong>{c.email}</strong></div>
              </div>
            </div>

            <details className="separador-arriba">
              <summary className="sumario-azul">
                Ver historial de compras ({compras.length})
              </summary>

              <div className="tabla-scroll">
                <table>
                  <thead>
                    <tr>
                      <th>ID venta</th>
                      <th>Fecha</th>
                      <th>Producto</th>
                      <th>Cantidad</th>
                      <th>Pago</th>
                      <th>Total</th>
                    </tr>
                  </thead>
                  <tbody>
                    {compras.length === 0 ? (
                      <tr>
                        <td colSpan="6" className="celda-vacia">
                          Este cliente todavía no tiene compras.
                        </td>
                      </tr>
                    ) : (
                      compras.map((v) => (
                        <tr key={v.idVenta}>
                          <td>#{v.idVenta}</td>
                          <td>{v.fecha}</td>
                          <td>{v.producto}</td>
                          <td>{v.cantidad}</td>
                          <td>{v.MetodoPago}</td>
                          <td>Bs {v.total.toFixed(2)}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </details>
          </section>
        );
      })}
    </div>
  );
}
