// Lee backend/.env si existe. No pisa una variable que ya esté en el entorno.
const fs = require('fs');
const path = require('path');

const archivo = path.join(__dirname, '..', '.env');
if (fs.existsSync(archivo)) {
  const texto = fs.readFileSync(archivo, 'utf8');
  for (const linea of texto.split(/\r?\n/)) {
    const limpia = linea.trim();
    if (limpia === '' || limpia.startsWith('#')) continue;
    const corte = limpia.indexOf('=');
    if (corte < 1) continue;
    const clave = limpia.slice(0, corte).trim();
    let valor = limpia.slice(corte + 1).trim();
    if ((valor.startsWith('"') && valor.endsWith('"')) || (valor.startsWith("'") && valor.endsWith("'"))) {
      valor = valor.slice(1, -1);
    }
    if (process.env[clave] === undefined) process.env[clave] = valor;
  }
}

// Alias entre nombres del .env del MVC y los scripts de Leonel.
if (!process.env.MYSQL_HOST && process.env.DB_HOST) process.env.MYSQL_HOST = process.env.DB_HOST;
if (!process.env.MYSQL_USER && process.env.DB_USER) process.env.MYSQL_USER = process.env.DB_USER;
if (process.env.MYSQL_PASSWORD === undefined && process.env.DB_PASSWORD !== undefined) {
  process.env.MYSQL_PASSWORD = process.env.DB_PASSWORD;
}
if (!process.env.ATLAS_DB_NAME && process.env.DB_NAME) process.env.ATLAS_DB_NAME = process.env.DB_NAME;

module.exports = {};