import { DatabaseSync } from "node:sqlite";
import { createHash } from "node:crypto";

// 1. Abrimos (o creamos) la base de datos SQLite3 en la carpeta backend/
const db = new DatabaseSync(process.env.DB_PATH || import.meta.dirname + "/datitos.db");

// Encendemos la validación de llaves foráneas (relaciones entre tablas)
db.exec("PRAGMA foreign_keys = ON");

// Función sencilla de 1 línea para encriptar contraseñas
export function encriptarPassword(texto) {
  return createHash("sha256").update(texto).digest("hex");
}

// Devuelve la fecha y hora actual de Bolivia (UTC-4) como "YYYY-MM-DD HH:MM:SS"
export function fechaActualBolivia() {
  const boliviaMs = Date.now() - 4 * 60 * 60 * 1000;
  return new Date(boliviaMs).toISOString().slice(0, 19).replace("T", " ");
}

// =========================================================
// 2. CREACIÓN DE LAS 7 TABLAS
// =========================================================
db.exec(`
  CREATE TABLE IF NOT EXISTS proveedor (
    idProveedor INTEGER PRIMARY KEY AUTOINCREMENT,
    nombre TEXT NOT NULL,
    apellido TEXT NOT NULL,
    direc TEXT NOT NULL,
    telef TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS Electrodomestico (
    codProducto INTEGER PRIMARY KEY AUTOINCREMENT,
    nombre TEXT NOT NULL,
    marca TEXT NOT NULL,
    categoria TEXT,
    modelo TEXT NOT NULL,
    precio REAL NOT NULL CHECK (precio > 0),
    stock INTEGER NOT NULL CHECK (stock >= 0),
    foto TEXT NOT NULL DEFAULT ''
  );

  CREATE TABLE IF NOT EXISTS Cliente (
    CI TEXT PRIMARY KEY,
    nombres TEXT NOT NULL,
    apellidos TEXT NOT NULL,
    telefono TEXT NOT NULL,
    direccion TEXT,
    email TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS Empleado (
    idEmpleado INTEGER PRIMARY KEY AUTOINCREMENT,
    CI TEXT NOT NULL UNIQUE,
    password TEXT NOT NULL,
    nombre TEXT NOT NULL,
    apellidoP TEXT NOT NULL,
    apellidoM TEXT,
    direcciones TEXT,
    salario REAL NOT NULL DEFAULT 0,
    idPermiso INTEGER NOT NULL DEFAULT 1
  );

  CREATE TABLE IF NOT EXISTS Venta (
    idVenta INTEGER PRIMARY KEY AUTOINCREMENT,
    CI TEXT NOT NULL,
    idEmpleado INTEGER NOT NULL,
    total REAL NOT NULL CHECK (total >= 0),
    MetodoPago TEXT NOT NULL,
    fecha TEXT NOT NULL,
    FOREIGN KEY (CI) REFERENCES Cliente(CI),
    FOREIGN KEY (idEmpleado) REFERENCES Empleado(idEmpleado)
  );

  CREATE TABLE IF NOT EXISTS detalleVenta (
    idVenta INTEGER NOT NULL,
    codProducto INTEGER NOT NULL,
    cantidad INTEGER NOT NULL CHECK (cantidad > 0),
    precioSubtotal REAL NOT NULL,
    precioUnitario REAL NOT NULL,
    PRIMARY KEY (idVenta, codProducto),
    FOREIGN KEY (idVenta) REFERENCES Venta(idVenta),
    FOREIGN KEY (codProducto) REFERENCES Electrodomestico(codProducto)
  );

  CREATE TABLE IF NOT EXISTS Suministra (
    idSuministra INTEGER PRIMARY KEY AUTOINCREMENT,
    idProveedor INTEGER NOT NULL,
    codProducto INTEGER NOT NULL,
    estadoPedido TEXT NOT NULL DEFAULT 'espera'
      CHECK (estadoPedido IN ('hecho', 'espera', 'cancelado')),
    cantidadPedido INTEGER NOT NULL DEFAULT 1 CHECK (cantidadPedido > 0),
    stockAplicado INTEGER NOT NULL DEFAULT 0,
    FOREIGN KEY (idProveedor) REFERENCES proveedor(idProveedor),
    FOREIGN KEY (codProducto) REFERENCES Electrodomestico(codProducto)
  );
`);

function cargarDatosInicialesLaPaz() {
  const yaTieneDatos = db.prepare("SELECT COUNT(*) AS n FROM Empleado").get().n > 0;
  if (yaTieneDatos) return;

  const insEmp = db.prepare(`
    INSERT INTO Empleado (CI, password, nombre, apellidoP, apellidoM, direcciones, salario, idPermiso)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);
  insEmp.run("eitan", encriptarPassword("ElBryanSeLaCome"), "Eitan Arturo", "Vargas", "Gironda", "Periférica #34", 15000, 1);
  insEmp.run("TheTio", encriptarPassword("Estaspichi123"), "Ivan Wilfredo", "Calle", "Andrade", "Villa Victoria #16", 13000, 2);
  insEmp.run("Andre", encriptarPassword("Andre123456789"), "Alex Andre", "Panduro", "Guzman", "Sopocachi #52", 14000, 3);
  insEmp.run("6845120", encriptarPassword("LaPaz2026"), "Camila", "Quispe", "Mamani", "Miraflores, Av. Busch #1420", 4200, 2);
  insEmp.run("7392014", encriptarPassword("LaPaz2026"), "Rodrigo", "Choque", "Condori", "Obrajes, Calle 14 #510", 3950, 2);

  const insProv = db.prepare("INSERT INTO proveedor (nombre, apellido, direc, telef) VALUES (?, ?, ?, ?)");
  insProv.run("Ramiro", "Mamani Apaza", "Calle Eloy Salmón #458, Zona Gran Poder", "71548290");
  insProv.run("Silvia", "Zeballos Loza", "Av. Huyustus #215, Galería Illimani", "72094135");
  insProv.run("Rubén", "Ticona Huanca", "Av. 16 de Julio #890, Ceja El Alto", "67018342");
  insProv.run("Patricia", "Peñaranda Torrez", "Av. Montenegro #1340, San Miguel", "76239011");

  const insProd = db.prepare(`
    INSERT INTO Electrodomestico (nombre, marca, categoria, modelo, precio, stock, foto)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);
  insProd.run("Refrigerador No Frost 380L", "Samsung", "Cocina", "RT38K5930", 4200, 8, "");
  insProd.run("Smart TV 55\" Crystal UHD 4K", "Samsung", "Televisores", "UN55CU7000", 3850, 12, "");
  insProd.run("Lavadora Carga Frontal 12 Kg", "LG", "Lavado", "WM12WVC4S6", 4490, 7, "");
  insProd.run("Licuadora Clásica Reversible 600W", "Oster", "Cocina", "BLSTPYG1210", 680, 20, "");
  insProd.run("Cocina a Gas 5 Hornallas Inox", "Mabe", "Cocina", "CMP7620FX0", 3150, 6, "");
  insProd.run("Estufa Eléctrica Halógena", "Philips", "Climatización", "PH-HEAT1200", 420, 15, "");
  insProd.run("Horno Microondas Digital 31 L", "LG", "Cocina", "MS1196DIR", 1290, 9, "");
  insProd.run("Aspiradora Robot Inteligente S10", "Xiaomi", "Hogar", "B106GL", 2180, 5, "");

  const insCli = db.prepare("INSERT INTO Cliente (CI, nombres, apellidos, telefono, direccion, email) VALUES (?, ?, ?, ?, ?, ?)");
  insCli.run("4891205", "Marcelo", "Iturri Rada", "70641289", "Sopocachi, Av. 6 de Agosto #2410", "m.iturri@correo.bo");
  insCli.run("6120943", "Daniela", "Flores Quisbert", "77293014", "Miraflores, Av. Saavedra #1850", "daniela.flores@gmail.com");
  insCli.run("5938172", "Jorge Luis", "Aguilar Nina", "68012495", "San Pedro, Calle Colombia #445", "jaguilar.lpz@hotmail.com");
  insCli.run("8204156", "Valeria", "Salinas Machicado", "71590382", "Calacoto, Av. Ballivián #1120", "valeria.salinas@correo.bo");
  insCli.run("7419028", "Álvaro", "Poma Limachi", "67148203", "Villa Fátima, Av. Las Américas #330", "alvaro.poma@gmail.com");

  const insVenta = db.prepare("INSERT INTO Venta (CI, idEmpleado, total, MetodoPago, fecha) VALUES (?, ?, ?, ?, ?)");
  const insDet = db.prepare("INSERT INTO detalleVenta (idVenta, codProducto, cantidad, precioSubtotal, precioUnitario) VALUES (?, ?, ?, ?, ?)");
  const hoy = fechaActualBolivia().slice(0, 10);

  insVenta.run("4891205", 1, 4200, "Transferencia", "2026-11-28 11:20:00");
  insDet.run(1, 1, 1, 4200, 4200);

  insVenta.run("6120943", 2, 3850, "Tarjeta", "2026-11-29 16:45:00");
  insDet.run(2, 2, 1, 3850, 3850);

  insVenta.run("5938172", 2, 1360, "Efectivo", "2026-11-29 18:10:00");
  insDet.run(3, 4, 2, 1360, 680);

  insVenta.run("8204156", 1, 3150, "QR", `${hoy} 10:15:00`);
  insDet.run(4, 5, 1, 3150, 3150);

  insVenta.run("7419028", 1, 680, "QR", `${hoy} 15:30:00`);
  insDet.run(5, 4, 1, 680, 680);

  const insPed = db.prepare("INSERT INTO Suministra (idProveedor, codProducto, estadoPedido, cantidadPedido, stockAplicado) VALUES (?, ?, ?, ?, ?)");
  insPed.run(1, 1, "hecho", 5, 1);
  insPed.run(2, 4, "espera", 10, 0);
  insPed.run(3, 5, "espera", 4, 0);
  insPed.run(1, 2, "cancelado", 3, 0);
}

cargarDatosInicialesLaPaz();

export default db;
