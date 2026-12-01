import { useState, useEffect } from "react";

const API = "http://localhost:3001/api";

export default function Proveedores({ mostrarAviso }) {
  // estados de proveedores y pedidos
  const [pedidos, setPedidos] = useState([]);
  const [proveedores, setProveedores] = useState([]);
  const [productos, setProductos] = useState([]);
  const [buscar, setBuscar] = useState("");

  // inputs para nuevo proveedor
  const [nombre, setNombre] = useState("");
  const [apellido, setApellido] = useState("");
  const [direc, setDirec] = useState("");
  const [telef, setTelef] = useState("");

  // Inputs para nuevo pedido
  const [idProveedor, setIdProveedor] = useState("");
  const [codProducto, setCodProducto] = useState("");
  const [cantidadPedido, setCantidadPedido] = useState("1");

  // funciones y casrga de datos
  async function cargarDatos(textoBuscar) {
    const res = await fetch(`${API}/proveedores?buscar=${textoBuscar}`);
    const datos = await res.json();

    setPedidos(datos.pedidos);
    setProveedores(datos.proveedores);
    setProductos(datos.productos);

    if (!idProveedor && datos.proveedores.length > 0) {
      setIdProveedor(String(datos.proveedores[0].idProveedor));
    }
    if (!codProducto && datos.productos.length > 0) {
      setCodProducto(String(datos.productos[0].codProducto));
    }
  }

  useEffect(() => {
    cargarDatos("");
  }, []);

  async function guardarProveedor(e) {
    e.preventDefault();

    const res = await fetch(`${API}/proveedores`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ nombre, apellido, direc, telef }),
    });

    const datos = await res.json();
    if (!res.ok) {
      mostrarAviso(datos.error, "error");
      return;
    }

    mostrarAviso("Proveedor registrado", "exito");
    setNombre("");
    setApellido("");
    setDirec("");
    setTelef("");
    cargarDatos(buscar);
  }

  async function guardarPedido(e) {
    e.preventDefault();

    const res = await fetch(`${API}/pedidos`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ idProveedor, codProducto, cantidadPedido }),
    });

    const datos = await res.json();
    if (!res.ok) {
      mostrarAviso(datos.error, "error");
      return;
    }

    mostrarAviso("Pedido registrado.", "exito");
    setCantidadPedido("1");
    cargarDatos(buscar);
  }

  async function cambiarEstado(idSuministra, nuevoEstado) {
    const res = await fetch(`${API}/pedidos/${idSuministra}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ estadoPedido: nuevoEstado }),
    });

    const datos = await res.json();
    if (!res.ok) {
      mostrarAviso(datos.error, "error");
      return;
    }

    mostrarAviso(datos.mensaje, "exito");
    cargarDatos(buscar);
  }

  return (
    <div>
      <div className="bloque-titulo">
        <h1 className="titulo-pagina">Proveedores y pedidos</h1>
        <p className="texto-gris">
          Consulta proveedores, registra pedidos y actualiza el stock al recibirlos.
        </p>
      </div>

      <div className="grilla-2">
        <details className="tarjeta">
          <summary className="sumario-azul">＋ Registrar proveedor</summary>

          <form onSubmit={guardarProveedor} className="separador-arriba">
            <div className="grilla-2">
              <label>
                Nombre *
                <input value={nombre} onChange={(e) => setNombre(e.target.value)} required />
              </label>
              <label>
                Apellido *
                <input value={apellido} onChange={(e) => setApellido(e.target.value)} required />
              </label>
              <label>
                Dirección *
                <input value={direc} onChange={(e) => setDirec(e.target.value)} required />
              </label>
              <label>
                Teléfono *
                <input value={telef} onChange={(e) => setTelef(e.target.value)} required />
              </label>
            </div>

            <button type="submit" className="btn-marca">
              Guardar proveedor
            </button>
          </form>
        </details>

        <details className="tarjeta">
          <summary className="sumario-azul">＋ Registrar pedido</summary>

          <form onSubmit={guardarPedido} className="separador-arriba">
            <label>
              Proveedor
              <select
                value={idProveedor}
                onChange={(e) => setIdProveedor(e.target.value)}
                required
              >
                {proveedores.map((pr) => (
                  <option key={pr.idProveedor} value={pr.idProveedor}>
                    #{pr.idProveedor} — {pr.nombre} {pr.apellido}
                  </option>
                ))}
              </select>
            </label>

            <label>
              Producto
              <select
                value={codProducto}
                onChange={(e) => setCodProducto(e.target.value)}
                required
              >
                {productos.map((p) => (
                  <option key={p.codProducto} value={p.codProducto}>
                    #{p.codProducto} — {p.nombre} (Stock: {p.stock})
                  </option>
                ))}
              </select>
            </label>

            <label>
              Cantidad solicitada
              <input
                type="number"
                min="1"
                value={cantidadPedido}
                onChange={(e) => setCantidadPedido(e.target.value)}
                required
              />
            </label>

            <button type="submit" className="btn-marca">
              Guardar pedido
            </button>
          </form>
        </details>
      </div>

      <form
        className="tarjeta"
        onSubmit={(e) => {
          e.preventDefault();
          cargarDatos(buscar);
        }}
      >
        <label>
          Buscar por proveedor o producto
          <input
            placeholder="Buscar pedidos..."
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
              cargarDatos("");
            }}
          >
            Limpiar
          </button>
        </div>
      </form>

      <div className="tarjeta tabla-scroll">
        <table>
          <thead>
            <tr>
              <th>Pedido</th>
              <th>Proveedor</th>
              <th>Producto</th>
              <th>Marca</th>
              <th>Cantidad</th>
              <th>Stock actual</th>
              <th>Estado</th>
              <th>Cambiar estado</th>
            </tr>
          </thead>
          <tbody>
            {pedidos.length === 0 ? (
              <tr>
                <td colSpan="8" className="celda-vacia">
                  No se encontraron pedidos.
                </td>
              </tr>
            ) : (
              pedidos.map((p) => (
                <tr key={p.idSuministra}>
                  <td>#{p.idSuministra}</td>
                  <td>{p.proveedor}</td>
                  <td><strong>{p.producto}</strong></td>
                  <td>{p.marca}</td>
                  <td><strong>{p.cantidadPedido}</strong></td>
                  <td>{p.stockActual} disp.</td>
                  <td>
                    <span className={`insignia insignia-${p.estadoPedido}`}>
                      {p.estadoPedido}
                    </span>
                  </td>
                  <td>
                    {p.stockAplicado ? (
                      <span className="texto-completado">Pedido completado</span>
                    ) : (
                      <div className="fila-estado">
                        <select
                          value={p.estadoPedido}
                          onChange={(e) =>
                            cambiarEstado(p.idSuministra, e.target.value)
                          }
                        >
                          <option value="espera">Espera</option>
                          <option value="hecho">Hecho (sumar stock)</option>
                          <option value="cancelado">Cancelado</option>
                        </select>
                      </div>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <details className="tarjeta">
        <summary className="sumario-azul">
          Directorio de todos los proveedores ({proveedores.length})
        </summary>

        <div className="tabla-scroll separador-arriba">
          <table>
            <thead>
              <tr>
                <th>ID</th>
                <th>Nombre completo</th>
                <th>Dirección</th>
                <th>Teléfono</th>
              </tr>
            </thead>
            <tbody>
              {proveedores.map((pr) => (
                <tr key={pr.idProveedor}>
                  <td>#{pr.idProveedor}</td>
                  <td>
                    {pr.nombre} {pr.apellido}
                  </td>
                  <td>{pr.direc}</td>
                  <td>{pr.telef}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </div>
  );
}
