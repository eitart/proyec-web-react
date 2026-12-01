import { useState, useEffect } from "react";

const API = "http://localhost:3001/api";

export default function Ventas({ usuario, mostrarAviso }) {
  // estados para guardar en useState
  const [ventas, setVentas] = useState([]);
  const [hoy, setHoy] = useState("");
  const [buscar, setBuscar] = useState("");
  const [orden, setOrden] = useState("fecha");

  // Estados del formss
  const [modoFormulario, setModoFormulario] = useState(false);
  const [ventaEditando, setVentaEditando] = useState(null);

  // Listas para los (selcts-vals) de los forms
  const [clientes, setClientes] = useState([]);
  const [productos, setProductos] = useState([]);
  const [CI, setCI] = useState("");
  const [codProducto, setCodProducto] = useState("");
  const [cantidad, setCantidad] = useState("1");
  const [metodoPago, setMetodoPago] = useState("Efectivo");

  // Carga de datotess
  async function cargarVentas(textoBuscar, ordenElegido) {
    const res = await fetch(
      `${API}/ventas?buscar=${textoBuscar}&orden=${ordenElegido}`
    );
    const datos = await res.json();
    setVentas(datos.ventas);
    setHoy(datos.hoy);
  }

  useEffect(() => {
    cargarVentas("", "fecha");
  }, []);

  async function abrirFormulario(venta) {
    const resClientes = await fetch(`${API}/clientes?buscar=`);
    const datosClientes = await resClientes.json();
    setClientes(datosClientes.clientes);

    const resProductos = await fetch(`${API}/productos`);
    const listaProductos = await resProductos.json();
    setProductos(listaProductos);

    setVentaEditando(venta);

    if (venta) {
      setCI(venta.CI);
      setCodProducto(String(venta.codProducto));
      setCantidad(String(venta.cantidad));
      setMetodoPago(venta.MetodoPago);
    } else {
      setCI("");
      setCodProducto("");
      setCantidad("1");
      setMetodoPago("Efectivo");
    }

    setModoFormulario(true);
  }

  async function guardarVenta(e) {
    e.preventDefault();

    const url = ventaEditando
      ? `${API}/ventas/${ventaEditando.idVenta}`
      : `${API}/ventas`;
    const metodo = ventaEditando ? "PUT" : "POST";

    const res = await fetch(url, {
      method: metodo,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        CI,
        idEmpleado: usuario.idEmpleado,
        codProducto: Number(codProducto),
        cantidad: Number(cantidad),
        MetodoPago: metodoPago,
      }),
    });

    const datos = await res.json();
    if (!res.ok) {
      mostrarAviso(datos.error, "error");
      return;
    }

    mostrarAviso(datos.mensaje, "exito");
    setModoFormulario(false);
    cargarVentas(buscar, orden);
  }

  // Cálculo del total de lo q se llevara el cliente
  const prodElegido = productos.find(
    (p) => String(p.codProducto) === String(codProducto)
  );
  const precioActual = prodElegido ? prodElegido.precio : 0;
  const totalEstimado = precioActual * Number(cantidad || 0);

  // formulario y registro
  if (modoFormulario) {
    return (
      <div className="contenedor-angosto">
        <div className="bloque-titulo">
          <button className="btn-borde" onClick={() => setModoFormulario(false)}>
            ← Volver a ventas
          </button>
        </div>

        <section className="tarjeta">
          <h1 className="titulo-pagina">
            {ventaEditando
              ? `Editar venta #${ventaEditando.idVenta}`
              : "Registrar venta"}
          </h1>
          <p className="texto-gris">
            Selecciona el cliente, el producto y la cantidad.
          </p>

          <form onSubmit={guardarVenta} className="separador-arriba">
            <label>
              Cliente
              <select value={CI} onChange={(e) => setCI(e.target.value)} required>
                <option value="">Selecciona un cliente</option>
                {clientes.map((c) => (
                  <option key={c.CI} value={c.CI}>
                    {c.CI} — {c.nombres} {c.apellidos}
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
                <option value="">Selecciona un producto</option>
                {productos.map((p) => (
                  <option key={p.codProducto} value={p.codProducto}>
                    #{p.codProducto} — {p.nombre} — Bs {p.precio.toFixed(2)} (Stock: {p.stock})
                  </option>
                ))}
              </select>
            </label>

            <div className="grilla-2">
              <label>
                Cantidad
                <input
                  type="number"
                  min="1"
                  value={cantidad}
                  onChange={(e) => setCantidad(e.target.value)}
                  required
                />
              </label>

              <label>
                Método de pago
                <select
                  value={metodoPago}
                  onChange={(e) => setMetodoPago(e.target.value)}
                >
                  <option value="Efectivo">Efectivo</option>
                  <option value="QR">QR</option>
                  <option value="Tarjeta">Tarjeta</option>
                  <option value="Transferencia">Transferencia</option>
                </select>
              </label>
            </div>

            <div className="caja-total">
              <span>Total estimado</span>
              <span className="precio-grande">
                Bs {totalEstimado.toFixed(2)}
              </span>
            </div>

            <div className="acciones-fila">
              <button type="submit" className="btn-marca">
                Guardar venta
              </button>
              <button
                type="button"
                className="btn-borde"
                onClick={() => setModoFormulario(false)}
              >
                Cancelar
              </button>
            </div>
          </form>
        </section>
      </div>
    );
  }

  return (
    <div>
      <div className="fila-entre">
        <div>
          <h1 className="titulo-pagina">Registro de ventas</h1>
          <p className="texto-gris">Consulta ventas y edita las realizadas hoy.</p>
        </div>

        <button className="btn-marca" onClick={() => abrirFormulario(null)}>
          ＋ Registrar venta
        </button>
      </div>

      <form
        className="tarjeta"
        onSubmit={(e) => {
          e.preventDefault();
          cargarVentas(buscar, orden);
        }}
      >
        <div className="grilla-2">
          <label>
            ID venta, ID producto o nombre del producto
            <input
              placeholder="Ejemplo: 1 o Refrigerador"
              value={buscar}
              onChange={(e) => setBuscar(e.target.value)}
            />
          </label>

          <label>
            Ordenar por
            <select value={orden} onChange={(e) => setOrden(e.target.value)}>
              <option value="fecha">Fecha: más reciente</option>
              <option value="cliente">Cliente</option>
              <option value="vendedor">Vendedor</option>
            </select>
          </label>
        </div>

        <div className="acciones-fila">
          <button type="submit" className="btn-marca">
            Buscar
          </button>
          <button
            type="button"
            className="btn-borde"
            onClick={() => {
              setBuscar("");
              setOrden("fecha");
              cargarVentas("", "fecha");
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
              <th>ID venta</th>
              <th>Cliente</th>
              <th>Fecha</th>
              <th>Vendedor</th>
              <th>Producto</th>
              <th>Cant.</th>
              <th>Total</th>
              <th>Pago</th>
              <th>Acción</th>
            </tr>
          </thead>
          <tbody>
            {ventas.length === 0 ? (
              <tr>
                <td colSpan="9" className="celda-vacia">
                  No se encontraron ventas.
                </td>
              </tr>
            ) : (
              ventas.map((v) => (
                <tr key={v.idVenta}>
                  <td><strong>#{v.idVenta}</strong></td>
                  <td>{v.cliente}</td>
                  <td>{v.fecha}</td>
                  <td>{v.vendedor}</td>
                  <td>{v.producto}</td>
                  <td>{v.cantidad}</td>
                  <td><strong>Bs {v.total.toFixed(2)}</strong></td>
                  <td>{v.MetodoPago}</td>
                  <td>
                    {v.fecha.slice(0, 10) === hoy ? (
                      <button
                        className="btn-borde"
                        onClick={() => abrirFormulario(v)}
                      >
                        Editar
                      </button>
                    ) : (
                      <span className="texto-gris">Edición cerrada</span>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
