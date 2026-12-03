import { useState, useEffect } from "react";

const API = "/api";

export default function Productos({ mostrarAviso }) {
  // estados
  const [productos, setProductos] = useState([]);
  const [mostrarForm, setMostrarForm] = useState(false);

  const [nombre, setNombre] = useState("");
  const [marca, setMarca] = useState("");
  const [categoria, setCategoria] = useState("");
  const [modelo, setModelo] = useState("");
  const [precio, setPrecio] = useState("");
  const [stock, setStock] = useState("");
  const [foto, setFoto] = useState("");

  // funcionesss
  async function cargarProductos() {
    const res = await fetch(`${API}/productos`);
    const lista = await res.json();
    setProductos(lista);
  }

  useEffect(() => {
    cargarProductos();
  }, []);

  async function guardarProducto(e) {
    e.preventDefault();

    const res = await fetch(`${API}/productos`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        nombre,
        marca,
        categoria,
        modelo,
        precio: Number(precio),
        stock: Number(stock),
        foto,
      }),
    });

    const datos = await res.json();
    if (!res.ok) {
      mostrarAviso(datos.error, "error");
      return;
    }

    mostrarAviso("Producto registrado.", "exito");
    setNombre("");
    setMarca("");
    setCategoria("");
    setModelo("");
    setPrecio("");
    setStock("");
    setFoto("");
    setMostrarForm(false);
    cargarProductos();
  }

  return (
    <div>
      <section className="hero-banner">
        <p className="etiqueta-superior">ElectroStore · selección de tienda</p>
        <h1 className="titulo-pagina">Tecnología para tu espacio</h1>
        <p className="texto-gris">
          Explora el catálogo de electrodomésticos, revisa existencias y publica
          nuevos productos en el inventario.
        </p>
      </section>

      <div className="fila-entre">
        <div>
          <p className="etiqueta-superior">Descubre</p>
          <h2>Productos destacados ({productos.length})</h2>
        </div>

        <button
          className="btn-marca"
          onClick={() => setMostrarForm(!mostrarForm)}
        >
          {mostrarForm ? "Cerrar formulario" : "＋ Agregar producto"}
        </button>
      </div>

      {mostrarForm && (
        <form className="tarjeta" onSubmit={guardarProducto}>
          <h3>Nuevo electrodoméstico</h3>

          <div className="grilla-2">
            <label>
              Nombre *
              <input
                value={nombre}
                onChange={(e) => setNombre(e.target.value)}
                required
              />
            </label>
            <label>
              Marca *
              <input
                value={marca}
                onChange={(e) => setMarca(e.target.value)}
                required
              />
            </label>
            <label>
              Categoría
              <input
                value={categoria}
                onChange={(e) => setCategoria(e.target.value)}
              />
            </label>
            <label>
              Modelo *
              <input
                value={modelo}
                onChange={(e) => setModelo(e.target.value)}
                required
              />
            </label>
            <label>
              Precio en Bs *
              <input
                type="number"
                min="0.01"
                step="0.01"
                value={precio}
                onChange={(e) => setPrecio(e.target.value)}
                required
              />
            </label>
            <label>
              Stock inicial *
              <input
                type="number"
                min="0"
                step="1"
                value={stock}
                onChange={(e) => setStock(e.target.value)}
                required
              />
            </label>
          </div>

          <label>
            URL de foto (opcional)
            <input
              type="url"
              placeholder="https://..."
              value={foto}
              onChange={(e) => setFoto(e.target.value)}
            />
          </label>

          <button type="submit" className="btn-marca">
            PUBLICAR PRODUCTO
          </button>
        </form>
      )}

      <div className="grilla-productos">
        {productos.map((p) => (
          <article key={p.codProducto} className="card-producto">
            <div className="caja-foto">
              <span>📦</span>
              {p.foto && (
                <img
                  src={p.foto}
                  alt={p.nombre}
                  onError={(e) => (e.currentTarget.style.display = "none")}
                />
              )}
              <span className="etiqueta-categoria">
                {p.categoria || "Electrodoméstico"}
              </span>
            </div>

            <div className="cuerpo-producto">
              <p className="marca-modelo">
                {p.marca} · {p.modelo}
              </p>
              <h3 className="nombre-producto">{p.nombre}</h3>

              <div className="pie-producto">
                <div>
                  <span className="marca-modelo">PRECIO</span>
                  <div>
                    <strong>Bs {p.precio.toFixed(2)}</strong>
                  </div>
                </div>

                {p.stock > 0 ? (
                  <span className="texto-gris">{p.stock} en stock</span>
                ) : (
                  <span className="texto-agotado">Agotado</span>
                )}
              </div>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
