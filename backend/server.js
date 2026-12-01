import express from "express";
import cors from "cors";
import db, { encriptarPassword, fechaActualBolivia } from "./db.js";

const app = express();
app.use(cors());
app.use(express.json());

//funcion login

app.post("/api/login", (req, res) => {
  const { ci, password } = req.body;
  const empleado = db.prepare("SELECT * FROM Empleado WHERE CI = ?").get(ci);

  if (!empleado || empleado.password !== encriptarPassword(password)) {
    return res.status(401).json({ error: "Usuario o contraseña incorrectos." });
  }

  res.json({
    idEmpleado: empleado.idEmpleado,
    CI: empleado.CI,
    nombre: empleado.nombre,
    idPermiso: empleado.idPermiso,
  });
});

app.get("/api/perfil/:idEmpleado", (req, res) => {
  const id = Number(req.params.idEmpleado);

  const empleado = db
    .prepare("SELECT idEmpleado, CI, nombre, apellidoP, apellidoM, direcciones, salario FROM Empleado WHERE idEmpleado = ?")
    .get(id);

  if (!empleado) {
    return res.status(404).json({ error: "Empleado no encontrado." });
  }

  const resumen = db
    .prepare("SELECT COUNT(*) AS cantidad, COALESCE(SUM(total), 0) AS total FROM Venta WHERE idEmpleado = ?")
    .get(id);

  res.json({ empleado, resumen });
});
//funcion productos

app.get("/api/productos", (req, res) => {
  const lista = db.prepare("SELECT * FROM Electrodomestico ORDER BY nombre ASC").all();
  res.json(lista);
});

app.post("/api/productos", (req, res) => {
  const { nombre, marca, categoria, modelo, precio, stock, foto } = req.body;

  if (!nombre || !marca || !modelo || precio <= 0 || stock < 0) {
    return res.status(400).json({ error: "Revisa los datos obligatorios del producto." });
  }

  db.prepare(`
    INSERT INTO Electrodomestico (nombre, marca, categoria, modelo, precio, stock, foto)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(nombre, marca, categoria || "", modelo, Number(precio), Number(stock), foto || "");

  res.json({ mensaje: "Producto registrado." });
});

//funcion ventas
app.get("/api/ventas", (req, res) => {
  const buscar = (req.query.buscar || "").trim();
  const orden = req.query.orden || "fecha";

  let ordenSql = "v.fecha DESC";
  if (orden === "cliente") ordenSql = "c.nombres ASC";
  if (orden === "vendedor") ordenSql = "e.nombre ASC";

  const ventas = db.prepare(`
    SELECT
      v.idVenta, v.CI, v.fecha, v.total, v.MetodoPago,
      c.nombres || ' ' || c.apellidos AS cliente,
      e.nombre || ' ' || e.apellidoP AS vendedor,
      p.codProducto, p.nombre AS producto,
      d.cantidad, d.precioUnitario
    FROM Venta v
    JOIN Cliente c ON c.CI = v.CI
    JOIN Empleado e ON e.idEmpleado = v.idEmpleado
    JOIN detalleVenta d ON d.idVenta = v.idVenta
    JOIN Electrodomestico p ON p.codProducto = d.codProducto
    WHERE (? = '' OR CAST(v.idVenta AS TEXT) = ? OR CAST(p.codProducto AS TEXT) = ? OR p.nombre LIKE ?)
    ORDER BY ${ordenSql}, v.idVenta DESC
  `).all(buscar, buscar, buscar, `%${buscar}%`);

  res.json({ ventas, hoy: fechaActualBolivia().slice(0, 10) });
});

app.post("/api/ventas", (req, res) => {
  const { CI, idEmpleado, codProducto, cantidad, MetodoPago } = req.body;
  const cant = Number(cantidad);

  const producto = db.prepare("SELECT * FROM Electrodomestico WHERE codProducto = ?").get(codProducto);
  if (!CI || !producto || cant <= 0) {
    return res.status(400).json({ error: "Completa cliente, producto y cantidad válida." });
  }
  if (cant > producto.stock) {
    return res.status(400).json({ error: `Stock insuficiente. Disponible: ${producto.stock}` });
  }

  const total = Number((producto.precio * cant).toFixed(2));
  const fecha = fechaActualBolivia();

  db.exec("BEGIN");
  try {
    const r = db
      .prepare("INSERT INTO Venta (CI, idEmpleado, total, MetodoPago, fecha) VALUES (?, ?, ?, ?, ?)")
      .run(CI, idEmpleado, total, MetodoPago, fecha);

    const idVenta = Number(r.lastInsertRowid);

    db.prepare(`
      INSERT INTO detalleVenta (idVenta, codProducto, cantidad, precioSubtotal, precioUnitario)
      VALUES (?, ?, ?, ?, ?)
    `).run(idVenta, codProducto, cant, total, producto.precio);

    db.prepare("UPDATE Electrodomestico SET stock = stock - ? WHERE codProducto = ?").run(cant, codProducto);

    db.exec("COMMIT");
    res.json({ mensaje: "Venta guardada y stock actualizado." });
  } catch (err) {
    db.exec("ROLLBACK");
    res.status(400).json({ error: err.message });
  }
});

app.put("/api/ventas/:idVenta", (req, res) => {
  const idVenta = Number(req.params.idVenta);
  const { CI, codProducto, cantidad, MetodoPago } = req.body;
  const cant = Number(cantidad);

  const anterior = db.prepare(`
    SELECT v.*, d.codProducto, d.cantidad, d.precioUnitario
    FROM Venta v JOIN detalleVenta d ON d.idVenta = v.idVenta
    WHERE v.idVenta = ?
  `).get(idVenta);

  if (!anterior) return res.status(404).json({ error: "La venta no existe." });

  const hoy = fechaActualBolivia().slice(0, 10);
  if (anterior.fecha.slice(0, 10) !== hoy) {
    return res.status(400).json({ error: "Solo puedes editar ventas realizadas hoy." });
  }

  const producto = db.prepare("SELECT * FROM Electrodomestico WHERE codProducto = ?").get(codProducto);
  if (!producto || cant <= 0) {
    return res.status(400).json({ error: "Datos de venta inválidos." });
  }

  const mismoProducto = anterior.codProducto === Number(codProducto);
  const disponible = producto.stock + (mismoProducto ? anterior.cantidad : 0);
  if (cant > disponible) {
    return res.status(400).json({ error: `Stock insuficiente. Disponible: ${disponible}` });
  }

  const precio = mismoProducto ? anterior.precioUnitario : producto.precio;
  const total = Number((precio * cant).toFixed(2));

  db.exec("BEGIN");
  try {
    // 1. Devolver stock anterior
    db.prepare("UPDATE Electrodomestico SET stock = stock + ? WHERE codProducto = ?")
      .run(anterior.cantidad, anterior.codProducto);

    // 2. Actualizar venta y su detalle
    db.prepare("UPDATE Venta SET CI = ?, total = ?, MetodoPago = ? WHERE idVenta = ?")
      .run(CI, total, MetodoPago, idVenta);

    db.prepare("DELETE FROM detalleVenta WHERE idVenta = ?").run(idVenta);
    db.prepare(`
      INSERT INTO detalleVenta (idVenta, codProducto, cantidad, precioSubtotal, precioUnitario)
      VALUES (?, ?, ?, ?, ?)
    `).run(idVenta, codProducto, cant, total, precio);

    // 3. Descontar nuevo stock
    db.prepare("UPDATE Electrodomestico SET stock = stock - ? WHERE codProducto = ?")
      .run(cant, codProducto);

    db.exec("COMMIT");
    res.json({ mensaje: "Venta actualizada y stock ajustado." });
  } catch (err) {
    db.exec("ROLLBACK");
    res.status(400).json({ error: err.message });
  }
});
//clientes


app.get("/api/clientes", (req, res) => {
  const buscar = (req.query.buscar || "").trim();

  const clientes = db.prepare(`
    SELECT * FROM Cliente
    WHERE (? = '' OR CI = ? OR (nombres || ' ' || apellidos) LIKE ?)
    ORDER BY nombres ASC
  `).all(buscar, buscar, `%${buscar}%`);

  const historial = db.prepare(`
    SELECT v.CI, v.idVenta, v.fecha, v.total, v.MetodoPago, p.nombre AS producto, d.cantidad
    FROM Venta v
    JOIN detalleVenta d ON d.idVenta = v.idVenta
    JOIN Electrodomestico p ON p.codProducto = d.codProducto
    ORDER BY v.fecha DESC
  `).all();

  res.json({ clientes, historial });
});

app.post("/api/clientes", (req, res) => {
  const { CI, nombres, apellidos, telefono, direccion, email } = req.body;

  if (!CI || !nombres || !apellidos || !telefono || !email) {
    return res.status(400).json({ error: "Completa los campos obligatorios." });
  }

  const existe = db.prepare("SELECT CI FROM Cliente WHERE CI = ?").get(CI);
  if (existe) return res.status(400).json({ error: "Ya existe un cliente con ese CI." });

  db.prepare(`
    INSERT INTO Cliente (CI, nombres, apellidos, telefono, direccion, email)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run(CI, nombres, apellidos, telefono, direccion || "", email);

  res.json({ mensaje: "Cliente registrado." });
});
//Pedidos y.  proveedores

app.get("/api/proveedores", (req, res) => {
  const buscar = (req.query.buscar || "").trim();

  const pedidos = db.prepare(`
    SELECT
      s.idSuministra, s.estadoPedido, s.cantidadPedido, s.stockAplicado,
      pr.idProveedor, pr.nombre || ' ' || pr.apellido AS proveedor,
      p.codProducto, p.nombre AS producto, p.marca, p.stock AS stockActual
    FROM Suministra s
    JOIN proveedor pr ON pr.idProveedor = s.idProveedor
    JOIN Electrodomestico p ON p.codProducto = s.codProducto
    WHERE (? = '' OR (pr.nombre || ' ' || pr.apellido) LIKE ? OR p.nombre LIKE ?)
    ORDER BY s.idSuministra DESC
  `).all(buscar, `%${buscar}%`, `%${buscar}%`);

  const proveedores = db.prepare("SELECT * FROM proveedor ORDER BY nombre ASC").all();
  const productos = db.prepare("SELECT * FROM Electrodomestico ORDER BY nombre ASC").all();

  res.json({ pedidos, proveedores, productos });
});

app.post("/api/proveedores", (req, res) => {
  const { nombre, apellido, direc, telef } = req.body;
  if (!nombre || !apellido || !direc || !telef) {
    return res.status(400).json({ error: "Completa todos los datos del proveedor." });
  }

  db.prepare("INSERT INTO proveedor (nombre, apellido, direc, telef) VALUES (?, ?, ?, ?)")
    .run(nombre, apellido, direc, telef);

  res.json({ mensaje: "Proveedor registrado." });
});

app.post("/api/pedidos", (req, res) => {
  const { idProveedor, codProducto, cantidadPedido } = req.body;
  db.prepare("INSERT INTO Suministra (idProveedor, codProducto, estadoPedido, cantidadPedido) VALUES (?, ?, 'espera', ?)").run(Number(idProveedor), Number(codProducto), Number(cantidadPedido));

  res.json({ mensaje: "Pedido registrado." });
});

app.put("/api/pedidos/:idSuministra", (req, res) => {
  const idPedido = Number(req.params.idSuministra);
  const { estadoPedido } = req.body;

  const pedido = db.prepare("SELECT * FROM Suministra WHERE idSuministra = ?").get(idPedido);
  if (!pedido) return res.status(404).json({ error: "El pedido no existe." });

  if (pedido.stockAplicado && estadoPedido !== "hecho") {
    return res.status(400).json({ error: "Este pedido ya sumó stock y no se puede revertir." });
  }

  let mensaje = "Estado actualizado.";

  db.exec("BEGIN");
  try {
    if (estadoPedido === "hecho" && !pedido.stockAplicado) {
      db.prepare("UPDATE Electrodomestico SET stock = stock + ? WHERE codProducto = ?")
        .run(pedido.cantidadPedido, pedido.codProducto);
      mensaje = `Pedido recibido: se sumaron ${pedido.cantidadPedido} unidades al stock.`;
    }

    const nuevoStockAplicado = estadoPedido === "hecho" ? 1 : pedido.stockAplicado;
    db.prepare("UPDATE Suministra SET estadoPedido = ?, stockAplicado = ? WHERE idSuministra = ?")
      .run(estadoPedido, nuevoStockAplicado, idPedido);

    db.exec("COMMIT");
    res.json({ mensaje });
  } catch (err) {
    db.exec("ROLLBACK");
    res.status(400).json({ error: err.message });
  }
});
// Admin

app.get("/api/empleados", (req, res) => {
  const vendedores = db
    .prepare("SELECT idEmpleado, CI, nombre, apellidoP, apellidoM, direcciones, salario FROM Empleado WHERE idPermiso = 2 ORDER BY nombre ASC")
    .all();
  res.json(vendedores);
});

app.post("/api/empleados", (req, res) => {
  const { CI, nombre, apellidoP, apellidoM, direcciones, salario, password } = req.body;

  if (!CI || !nombre || !apellidoP || password.length < 8) {
    return res.status(400).json({ error: "Completa los datos obligatorios (contraseña mín. 8 caracteres)." });
  }

  const existe = db.prepare("SELECT idEmpleado FROM Empleado WHERE CI = ?").get(CI);
  if (existe) return res.status(400).json({ error: "Ya existe un empleado con ese CI." });

  db.prepare(`
    INSERT INTO Empleado (CI, nombre, apellidoP, apellidoM, direcciones, salario, password, idPermiso)
    VALUES (?, ?, ?, ?, ?, ?, ?, 2)
  `).run(CI, nombre, apellidoP, apellidoM || "", direcciones || "", Number(salario), encriptarPassword(password));

  res.json({ mensaje: "Vendedor registrado." });
});

// Servir el frontend compilado (en producción, dentro del contenedor)
const publicDir = process.env.PUBLIC_DIR;
if (publicDir) {
  app.use(express.static(publicDir));
  app.use((req, res, next) => {
    if (req.method !== "GET" || req.path.startsWith("/api")) return next();
    res.sendFile("index.html", { root: publicDir });
  });
}

const PORT = process.env.PORT || 3001;
app.listen(PORT, (err) => {
  if (err) throw err;
  console.log(`API ElectroStore + SQLite3 corriendo en http://localhost:${PORT}`);
});
