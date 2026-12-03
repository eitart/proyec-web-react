import { DatabaseSync } from "node:sqlite";
import { createHash } from "node:crypto";

// 1. Abrimos (o creamos) la base de datos SQLite3 en la carpeta backend/
const db = new DatabaseSync(
  process.env.DB_PATH || import.meta.dirname + "/datitos.db"
);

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

// =========================================================
// 3. DATOS INICIALES REALISTAS (LA PAZ, BOLIVIA)
// =========================================================
function cargarDatosInicialesLaPaz() {
  const yaTieneDatos =
    db.prepare("SELECT COUNT(*) AS n FROM Empleado").get().n > 0;
  if (yaTieneDatos) return;

  db.exec("BEGIN");

  // ---------------------------------------------------------
  // A) EMPLEADOS: Admin + 10 Vendedores (idPermiso = 2) + Andre
  // ---------------------------------------------------------
  const claveVendedor = encriptarPassword("LaPaz2026");
  const empleados = [
    ["eitan", encriptarPassword("ElBryanSeLaCome"), "Eitan Arturo", "Vargas", "Gironda", "Periférica #34", 15000, 1],
    ["TheTio", encriptarPassword("Estaspichi123"), "Ivan Wilfredo", "Calle", "Andrade", "Villa Victoria #16", 13000, 2],
    ["Andre", encriptarPassword("Andre123456789"), "Alex Andre", "Panduro", "Guzman", "Sopocachi #52", 14000, 3],
    ["6845120", claveVendedor, "Camila", "Quispe", "Mamani", "Miraflores, Av. Busch #1420", 4200, 2],
    ["7392014", claveVendedor, "Rodrigo", "Choque", "Condori", "Obrajes, Calle 14 #510", 3950, 2],
    ["8120459", claveVendedor, "Mariana", "Apaza", "Flores", "San Pedro, Calle Boquerón #230", 4100, 2],
    ["6094821", claveVendedor, "Diego", "Huanca", "Ticona", "Villa Fátima, Av. Las Américas #615", 3850, 2],
    ["7581930", claveVendedor, "Luciana", "Zeballos", "Loza", "Sopocachi, Calle Belisario Salinas #402", 4350, 2],
    ["9041285", claveVendedor, "Fernando", "Nina", "Poma", "Tembladerani, Av. Jaimes Freyre #890", 3900, 2],
    ["6739104", claveVendedor, "Paola", "Machicado", "Rada", "Achumani, Calle 18 #124", 4400, 2],
    ["8452019", claveVendedor, "Cristian", "Limachi", "Torrez", "Pampahasi, Calle 4 #78", 3800, 2],
    ["7190482", claveVendedor, "Andrea", "Peñaranda", "Aguilar", "Calacoto, Calle 15 #310", 4500, 2],
  ];

  const insEmp = db.prepare(`
    INSERT INTO Empleado (CI, password, nombre, apellidoP, apellidoM, direcciones, salario, idPermiso)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);
  for (const emp of empleados) insEmp.run(...emp);

  // ---------------------------------------------------------
  // B) 7 PROVEEDORES (Zonas comerciales de La Paz y El Alto)
  // ---------------------------------------------------------
  const proveedores = [
    ["Ramiro", "Mamani Apaza", "Calle Eloy Salmón #458, Zona Gran Poder", "71548290"],
    ["Silvia", "Zeballos Loza", "Av. Huyustus #215, Galería Illimani", "72094135"],
    ["Rubén", "Ticona Huanca", "Av. 16 de Julio #890, Ceja El Alto", "67018342"],
    ["Patricia", "Peñaranda Torrez", "Av. Montenegro #1340, San Miguel", "76239011"],
    ["Héctor", "Yujra Condori", "Av. Buenos Aires #1025, Max Paredes", "71284903"],
    ["Verónica", "Aliaga Mendoza", "Av. Saavedra #1620, Miraflores", "70519284"],
    ["Gonzalo", "Catacora Quisbert", "Av. Juan Pablo II #2450, El Alto", "68142097"],
  ];

  const insProv = db.prepare(
    "INSERT INTO proveedor (nombre, apellido, direc, telef) VALUES (?, ?, ?, ?)"
  );
  for (const prov of proveedores) insProv.run(...prov);

  // ---------------------------------------------------------
  // C) 30 PRODUCTOS (Electrodomésticos con precios en Bs)
  // ---------------------------------------------------------
  const productos = [
    ["Refrigerador No Frost 380L", "Samsung", "Refrigeración", "RT38K5930", 4200, 14, "https://thumb.wikimedia.org/wikipedia/commons/thumb/7/7b/Open_refrigerator_with_food_at_night.jpg/960px-Open_refrigerator_with_food_at_night.jpg"],
    ["Smart TV 55\" Crystal UHD 4K", "Samsung", "Televisores", "UN55CU7000", 3850, 18, "https://thumb.wikimedia.org/wikipedia/commons/thumb/e/e2/LG_smart_TV.jpg/960px-LG_smart_TV.jpg"],
    ["Lavadora Carga Frontal 12 Kg", "LG", "Lavado", "WM12WVC4S6", 4490, 11, "https://upload.wikimedia.org/wikipedia/commons/e/ec/LG_%EB%93%9C%EB%9F%BC%EC%84%B8%ED%83%81%EA%B8%B0%EC%99%80_%EC%8B%9D%EA%B8%B0%EC%84%B8%EC%B2%99%EA%B8%B0%2C_%EC%98%81%EA%B5%AD%EC%84%9C_%EB%AC%BC%EC%82%AC%EC%9A%A9_%ED%9A%A8%EC%9C%A8_%EC%B5%9C%EC%9A%B0%EC%88%98_%EC%A0%9C%ED%92%88_%EC%88%98%EC%83%81.jpg"],
    ["Licuadora Clásica Reversible 600W", "Oster", "Cocina", "BLSTPYG1210", 680, 28, "https://thumb.wikimedia.org/wikipedia/commons/thumb/d/d1/Food_Processor_2.jpg/960px-Food_Processor_2.jpg"],
    ["Cocina a Gas 5 Hornallas Inox", "Mabe", "Cocina", "CMP7620FX0", 3150, 10, "https://upload.wikimedia.org/wikipedia/commons/9/99/Gas_stove.jpg"],
    ["Estufa Eléctrica Halógena", "Philips", "Climatización", "PH-HEAT1200", 420, 25, "https://upload.wikimedia.org/wikipedia/commons/e/e7/Carbon_heater.jpg"],
    ["Horno Microondas Digital 31 L", "LG", "Cocina", "MS1196DIR", 1290, 16, "https://thumb.wikimedia.org/wikipedia/commons/thumb/0/08/Panasonic_NN-SD69LS_20220410.jpg/960px-Panasonic_NN-SD69LS_20220410.jpg"],
    ["Aspiradora Robot Inteligente S10", "Xiaomi", "Hogar", "B106GL", 2180, 9, "https://thumb.wikimedia.org/wikipedia/commons/thumb/6/6f/Reinigungsroboter_tcm_100.JPG/960px-Reinigungsroboter_tcm_100.JPG"],
    ["Smart TV 65\" QLED 4K", "Samsung", "Televisores", "QN65Q60C", 5990, 7, "https://thumb.wikimedia.org/wikipedia/commons/thumb/d/d0/Samsung_OLED_TV.jpg/960px-Samsung_OLED_TV.jpg"],
    ["Smart TV 43\" Full HD Google TV", "Hisense", "Televisores", "43A4KV", 2150, 20, "https://thumb.wikimedia.org/wikipedia/commons/thumb/8/8f/Mirai_LCD_TV.JPG/960px-Mirai_LCD_TV.JPG"],
    ["Refrigerador Side by Side 520L", "LG", "Refrigeración", "GS65SPP1", 7850, 5, "https://thumb.wikimedia.org/wikipedia/commons/thumb/6/69/LG%EC%A0%84%EC%9E%90%2C_%E2%80%98%EC%98%AC%ED%95%B4%EC%9D%98_%EB%85%B9%EC%83%89%EC%83%81%ED%92%88%E2%80%99_%EC%97%85%EA%B3%84_%EC%B5%9C%EB%8B%A4_%EC%88%98%EC%83%81.jpg/960px-LG%EC%A0%84%EC%9E%90%2C_%E2%80%98%EC%98%AC%ED%95%B4%EC%9D%98_%EB%85%B9%EC%83%89%EC%83%81%ED%92%88%E2%80%99_%EC%97%85%EA%B3%84_%EC%B5%9C%EB%8B%A4_%EC%88%98%EC%83%81.jpg"],
    ["Frigobar Compacto 93L", "Mabe", "Refrigeración", "RMF04BV0", 1380, 15, "https://thumb.wikimedia.org/wikipedia/commons/thumb/0/0c/Mini-bar.jpg/960px-Mini-bar.jpg"],
    ["Congelador Horizontal 200L", "Electrolux", "Refrigeración", "EFCC20C2", 2890, 8, "https://upload.wikimedia.org/wikipedia/commons/6/6c/Diepvriezer.jpg"],
    ["Lavadora Carga Superior 16 Kg", "Samsung", "Lavado", "WA16CG6441", 3420, 13, "https://thumb.wikimedia.org/wikipedia/commons/thumb/5/5a/Hitachi_Washer-dryer_BD-SV120KL.jpg/960px-Hitachi_Washer-dryer_BD-SV120KL.jpg"],
    ["Secadora de Ropa 9 Kg", "Whirlpool", "Lavado", "7MWGD1930", 3980, 6, "https://thumb.wikimedia.org/wikipedia/commons/thumb/a/a1/Whirlpool_Cabrio_Dryer.jpg/960px-Whirlpool_Cabrio_Dryer.jpg"],
    ["Cocina a Gas 4 Hornallas Blanca", "Electrolux", "Cocina", "52LBU", 1890, 17, "https://thumb.wikimedia.org/wikipedia/commons/thumb/7/7f/Electric_stove%2C_2002.jpg/960px-Electric_stove%2C_2002.jpg"],
    ["Freidora de Aire Digital 5.5L", "Oster", "Cocina", "CKSTAF55D", 890, 24, "https://thumb.wikimedia.org/wikipedia/commons/thumb/e/ef/Airfryer.jpg/960px-Airfryer.jpg"],
    ["Cafetera Espresso PrimaLatte", "Oster", "Cocina", "BVSTEM6603", 1450, 12, "https://thumb.wikimedia.org/wikipedia/commons/thumb/5/59/Rocket_silver_metal_espresso_machine_on_table.jpg/960px-Rocket_silver_metal_espresso_machine_on_table.jpg"],
    ["Batidora de Pedestal Planetaria", "Bosch", "Cocina", "MUMS2EW00", 1720, 10, "https://thumb.wikimedia.org/wikipedia/commons/thumb/c/c3/Handheld_Electric_Beater.jpg/960px-Handheld_Electric_Beater.jpg"],
    ["Hervidor Eléctrico Inox 1.7L", "Philips", "Cocina", "HD9350", 310, 32, "https://thumb.wikimedia.org/wikipedia/commons/thumb/c/c8/Bernadotte_Wasserkessel.jpg/960px-Bernadotte_Wasserkessel.jpg"],
    ["Olla Arrocera Multiuso 1.8L", "Oster", "Cocina", "CKSTRC6130", 390, 26, "https://upload.wikimedia.org/wikipedia/commons/d/d6/Rice_Cooker_1.png"],
    ["Tostadora de Pan 2 Ranuras", "Black+Decker", "Cocina", "TR21600", 240, 22, "https://thumb.wikimedia.org/wikipedia/commons/thumb/e/ec/Consumer_Reports_-_Hamilton_Beach_Digital_toaster.tiff/lossless-page1-960px-Consumer_Reports_-_Hamilton_Beach_Digital_toaster.tiff.png"],
    ["Extractor de Jugos Centrífugo", "Philips", "Cocina", "HR1832", 620, 14, "https://thumb.wikimedia.org/wikipedia/commons/thumb/b/bb/Karottensaft.JPG/960px-Karottensaft.JPG"],
    ["Horno Eléctrico Convector 45L", "Black+Decker", "Cocina", "TO4520B", 980, 15, "https://thumb.wikimedia.org/wikipedia/commons/thumb/4/41/Tabletop_convection_oven.jpg/960px-Tabletop_convection_oven.jpg"],
    ["Plancha a Vapor Cerámica", "Tefal", "Hogar", "FV2836", 340, 29, "https://thumb.wikimedia.org/wikipedia/commons/thumb/c/ca/Teal_and_white_electric_steam_iron_-_side_view.jpg/960px-Teal_and_white_electric_steam_iron_-_side_view.jpg"],
    ["Aspiradora de Trineo Ciclónica", "Electrolux", "Hogar", "EASC11", 860, 16, "https://thumb.wikimedia.org/wikipedia/commons/thumb/7/7a/Numatic_Henry_vacuum_cleaner_%283308986870%29_%28cropped%29.jpg/960px-Numatic_Henry_vacuum_cleaner_%283308986870%29_%28cropped%29.jpg"],
    ["Calefactor Óleo Eléctrico 9 Aletas", "Mabe", "Climatización", "CMO09B", 740, 19, "https://thumb.wikimedia.org/wikipedia/commons/thumb/4/49/Oil_Heater_5293.jpg/960px-Oil_Heater_5293.jpg"],
    ["Purificador de Aire Smart 4 Lite", "Xiaomi", "Climatización", "AC-M17-SC", 1350, 11, "https://thumb.wikimedia.org/wikipedia/commons/thumb/c/c6/Sharp_FU-888SV_20061017.jpg/960px-Sharp_FU-888SV_20061017.jpg"],
    ["Parlante Bluetooth PartyBox 110", "JBL", "Audio", "JBLPARTYBOX110", 2950, 8, "https://upload.wikimedia.org/wikipedia/commons/6/6e/Google_Home_sitting_on_table.jpg"],
    ["Barra de Sonido 2.1 con Subwoofer", "Sony", "Audio", "HT-S400", 1980, 12, "https://thumb.wikimedia.org/wikipedia/commons/thumb/b/bc/LG_LAS260B_Soundbar.jpg/960px-LG_LAS260B_Soundbar.jpg"],
  ];

  const insProd = db.prepare(`
    INSERT INTO Electrodomestico (nombre, marca, categoria, modelo, precio, stock, foto)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);
  for (const prod of productos) insProd.run(...prod);

  // ---------------------------------------------------------
  // D) 15 CLIENTES PACEÑOS (Para distribuir las 50 ventas)
  // ---------------------------------------------------------
  const clientes = [
    ["4891205", "Marcelo", "Iturri Rada", "70641289", "Sopocachi, Av. 6 de Agosto #2410", "m.iturri@correo.bo"],
    ["6120943", "Daniela", "Flores Quisbert", "77293014", "Miraflores, Av. Saavedra #1850", "daniela.flores@gmail.com"],
    ["5938172", "Jorge Luis", "Aguilar Nina", "68012495", "San Pedro, Calle Colombia #445", "jaguilar.lpz@hotmail.com"],
    ["8204156", "Valeria", "Salinas Machicado", "71590382", "Calacoto, Av. Ballivián #1120", "valeria.salinas@correo.bo"],
    ["7419028", "Álvaro", "Poma Limachi", "67148203", "Villa Fátima, Av. Las Américas #330", "alvaro.poma@gmail.com"],
    ["6384910", "Gabriela", "Montaño Céspedes", "72048192", "Obrajes, Av. 14 de Septiembre #590", "gmontano@correo.bo"],
    ["5102948", "Ramiro", "Gutiérrez Alarcón", "71502948", "Irpavi, Calle 5 #210", "rgutierrez.lp@gmail.com"],
    ["7940182", "Natalia", "Velasco Sanjinés", "76591024", "Cota Cota, Calle 28 #85", "nvelasco@gmail.com"],
    ["4729103", "Óscar", "Chura Mamani", "67093812", "El Alto, Zona 16 de Julio #412", "ochura@hotmail.com"],
    ["8591024", "Claudia", "Rivera Ormachea", "70182940", "Achumani, Calle 29 #140", "crivera@correo.bo"],
    ["6918274", "Mauricio", "Llanos Paredes", "77510928", "Miraflores, Calle Díaz Romero #98", "mllanos@gmail.com"],
    ["5482910", "Beatriz", "Kenta Callisaya", "68190245", "Villa Copacabana, Av. Tito Yupanqui #301", "bkenta@gmail.com"],
    ["9102847", "Sebastián", "Arce Hinojosa", "72581903", "San Miguel, Calle 21 #770", "sarce@correo.bo"],
    ["6029184", "Carla", "Tintaya Aduviri", "71940281", " Pura Pura, Av. Vásquez #520", "ctintaya@gmail.com"],
    ["7301928", "Eduardo", "Soria Galvarro", "70692814", "Sopocachi, Plaza Avaroa #115", "esoria@correo.bo"],
  ];

  const insCli = db.prepare(
    "INSERT INTO Cliente (CI, nombres, apellidos, telefono, direccion, email) VALUES (?, ?, ?, ?, ?, ?)"
  );
  for (const cli of clientes) insCli.run(...cli);

  // ---------------------------------------------------------
  // E) 50 VENTAS REALISTAS (44 históricas + 6 del día de hoy)
  // ---------------------------------------------------------
  const hoy = fechaActualBolivia().slice(0, 10);

  // Formato: [CI, idEmpleado, codProducto (1..30), cantidad, MetodoPago, fecha]
  const semillasVentas = [
    ["4891205", 1, 1, 1, "Transferencia", "2026-10-15 10:15:00"],
    ["6120943", 2, 4, 2, "QR", "2026-10-16 11:30:00"],
    ["5938172", 4, 7, 1, "Efectivo", "2026-10-17 15:20:00"],
    ["8204156", 5, 2, 1, "Tarjeta", "2026-10-18 17:45:00"],
    ["7419028", 6, 20, 2, "QR", "2026-10-19 09:50:00"],
    ["6384910", 7, 17, 1, "QR", "2026-10-20 14:10:00"],
    ["5102948", 8, 3, 1, "Transferencia", "2026-10-21 16:05:00"],
    ["7940182", 9, 25, 1, "Efectivo", "2026-10-22 12:40:00"],
    ["4729103", 10, 16, 1, "Efectivo", "2026-10-23 18:15:00"],
    ["8591024", 11, 9, 1, "Tarjeta", "2026-10-24 11:00:00"],
    ["6918274", 12, 18, 1, "QR", "2026-10-25 13:25:00"],
    ["5482910", 2, 6, 2, "Efectivo", "2026-10-26 10:50:00"],
    ["9102847", 4, 29, 1, "Tarjeta", "2026-10-27 19:00:00"],
    ["6029184", 5, 21, 1, "QR", "2026-10-28 15:35:00"],
    ["7301928", 6, 8, 1, "Transferencia", "2026-10-29 17:10:00"],
    ["4891205", 7, 30, 1, "Tarjeta", "2026-11-01 11:20:00"],
    ["6120943", 8, 12, 1, "QR", "2026-11-02 14:45:00"],
    ["5938172", 9, 22, 2, "Efectivo", "2026-11-03 16:30:00"],
    ["8204156", 10, 11, 1, "Transferencia", "2026-11-04 10:25:00"],
    ["7419028", 11, 10, 1, "QR", "2026-11-05 18:40:00"],
    ["6384910", 12, 19, 1, "Tarjeta", "2026-11-06 12:15:00"],
    ["5102948", 1, 5, 1, "Transferencia", "2026-11-07 15:50:00"],
    ["7940182", 2, 24, 1, "QR", "2026-11-08 09:40:00"],
    ["4729103", 4, 13, 1, "Efectivo", "2026-11-09 17:20:00"],
    ["8591024", 5, 28, 1, "QR", "2026-11-10 13:10:00"],
    ["6918274", 6, 14, 1, "Transferencia", "2026-11-11 11:55:00"],
    ["5482910", 7, 23, 1, "Efectivo", "2026-11-12 16:40:00"],
    ["9102847", 8, 15, 1, "Tarjeta", "2026-11-14 14:05:00"],
    ["6029184", 9, 26, 1, "QR", "2026-11-15 10:30:00"],
    ["7301928", 10, 27, 2, "QR", "2026-11-16 18:00:00"],
    ["4891205", 11, 17, 1, "Efectivo", "2026-11-18 12:25:00"],
    ["6120943", 12, 20, 1, "QR", "2026-11-19 15:15:00"],
    ["5938172", 1, 2, 1, "Transferencia", "2026-11-20 17:45:00"],
    ["8204156", 2, 4, 1, "QR", "2026-11-21 11:10:00"],
    ["7419028", 4, 7, 1, "Efectivo", "2026-11-22 13:50:00"],
    ["6384910", 5, 1, 1, "Tarjeta", "2026-11-23 16:20:00"],
    ["5102948", 6, 25, 2, "QR", "2026-11-24 10:05:00"],
    ["7940182", 7, 10, 1, "Transferencia", "2026-11-25 14:35:00"],
    ["4729103", 8, 21, 2, "Efectivo", "2026-11-26 18:10:00"],
    ["8591024", 9, 30, 1, "Tarjeta", "2026-11-27 11:40:00"],
    ["6918274", 10, 6, 1, "QR", "2026-11-28 15:25:00"],
    ["5482910", 11, 16, 1, "Efectivo", "2026-11-29 12:00:00"],
    ["9102847", 12, 3, 1, "Transferencia", "2026-11-30 16:50:00"],
    ["6029184", 2, 18, 1, "QR", "2026-12-01 11:30:00"],
    // 6 ventas de HOY (habilitadas para probar el botón "Editar")
    ["7301928", 1, 5, 1, "QR", `${hoy} 09:15:00`],
    ["4891205", 4, 17, 2, "QR", `${hoy} 10:05:00`],
    ["8204156", 5, 14, 1, "Transferencia", `${hoy} 11:20:00`],
    ["6120943", 1, 4, 1, "Efectivo", `${hoy} 12:40:00`],
    ["9102847", 7, 29, 1, "Tarjeta", `${hoy} 14:10:00`],
    ["6384910", 12, 20, 3, "QR", `${hoy} 15:30:00`],
  ];

  const insVenta = db.prepare(
    "INSERT INTO Venta (CI, idEmpleado, total, MetodoPago, fecha) VALUES (?, ?, ?, ?, ?)"
  );
  const insDet = db.prepare(
    "INSERT INTO detalleVenta (idVenta, codProducto, cantidad, precioSubtotal, precioUnitario) VALUES (?, ?, ?, ?, ?)"
  );

  for (const [ci, idEmp, codProd, cant, pago, fecha] of semillasVentas) {
    const precioUnit = productos[codProd - 1][4];
    const subtotal = Number((precioUnit * cant).toFixed(2));
    const r = insVenta.run(ci, idEmp, subtotal, pago, fecha);
    insDet.run(Number(r.lastInsertRowid), codProd, cant, subtotal, precioUnit);
  }

  // ---------------------------------------------------------
  // F) PEDIDOS A LOS 7 PROVEEDORES (Suministra)
  // ---------------------------------------------------------
  const pedidos = [
    [1, 1, "hecho", 6, 1],
    [2, 4, "espera", 12, 0],
    [3, 5, "espera", 5, 0],
    [4, 9, "hecho", 4, 1],
    [5, 16, "espera", 8, 0],
    [6, 20, "hecho", 15, 1],
    [7, 10, "espera", 10, 0],
    [1, 2, "cancelado", 3, 0],
    [4, 29, "espera", 6, 0],
    [5, 27, "hecho", 10, 1],
  ];

  const insPed = db.prepare(
    "INSERT INTO Suministra (idProveedor, codProducto, estadoPedido, cantidadPedido, stockAplicado) VALUES (?, ?, ?, ?, ?)"
  );
  for (const ped of pedidos) insPed.run(...ped);

  db.exec("COMMIT");
}

cargarDatosInicialesLaPaz();

export default db;
