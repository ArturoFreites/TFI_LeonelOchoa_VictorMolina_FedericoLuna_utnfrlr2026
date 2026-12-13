/**
 * Crea la base (esquema de Leonel en crear_base.sql) y carga preparar-datos-prueba.js.
 * Contraseñas en texto plano, igual que aa8d4f4.
 */
const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');

require('../config/entorno');

const DB_HOST = process.env.DB_HOST || process.env.MYSQL_HOST || 'localhost';
const DB_PORT = Number(process.env.DB_PORT || 3306);
const DB_USER = process.env.DB_USER || process.env.MYSQL_USER || 'root';
const DB_PASSWORD = process.env.DB_PASSWORD ?? process.env.MYSQL_PASSWORD ?? '';
const DB_NAME = process.env.DB_NAME || process.env.ATLAS_DB_NAME || 'atlas';

async function ejecutarSqlArchivo(conexion, ruta) {
  let sql = fs.readFileSync(ruta, 'utf8');
  sql = sql.replace(/CREATE DATABASE IF NOT EXISTS atlas/gi, `DROP DATABASE IF EXISTS \`${DB_NAME}\`; CREATE DATABASE \`${DB_NAME}\``);
  sql = sql.replace(/USE atlas;/gi, `USE \`${DB_NAME}\`;`);
  await conexion.query({ sql, multipleStatements: true });
}

async function main() {
  const conexion = await mysql.createConnection({
    host: DB_HOST,
    port: DB_PORT,
    user: DB_USER,
    password: DB_PASSWORD,
    multipleStatements: true,
  });

  console.log(`📦 Creando base ${DB_NAME} con esquema aa8d4f4...`);
  const sqlPath = path.join(__dirname, 'crear_base.sql');
  await ejecutarSqlArchivo(conexion, sqlPath);
  await conexion.end();

  process.env.DB_NAME = DB_NAME;
  process.env.ATLAS_DB_NAME = DB_NAME;
  console.log('📋 Cargando datos de prueba (preparar-datos-prueba.js)...');
  require('../preparar-datos-prueba');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});