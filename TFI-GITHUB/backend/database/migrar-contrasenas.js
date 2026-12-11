/**
 * Script de migración de contraseñas de texto plano a bcrypt
 * 
 * Uso: node database/migrar-contrasenas.js
 * 
 * Este script convierte todas las contraseñas en texto plano de la tabla USUARIO
 * a hashes bcrypt de forma idempotente (no rehasheala contraseñas ya hasheadas).
 * 
 * Se ejecuta una sola vez después de migrar de la versión original del sistema.
 * Es seguro ejecutarlo múltiples veces: detecta hashes bcrypt existentes y los omite.
 */

const mysql = require('mysql2/promise');
const bcrypt = require('bcrypt');
require('dotenv').config();

const DB_HOST = process.env.DB_HOST || 'localhost';
const DB_PORT = process.env.DB_PORT || 3306;
const DB_USER = process.env.DB_USER || 'atlas';
const DB_PASSWORD = process.env.DB_PASSWORD || 'atlas';
const DB_NAME = process.env.DB_NAME || 'atlas';

const SALT_ROUNDS = 10;

/**
 * Detecta si una contraseña ya es un hash bcrypt
 * Los hashes bcrypt comienzan con $2a$, $2b$ o $2y$ y tienen exactamente 60 caracteres
 */
function esBcrypt(contrasena) {
  if (!contrasena || typeof contrasena !== 'string') {
    return false;
  }
  // Patrón bcrypt: $2[aby]$\d{2}\$.{53}
  return /^\$2[aby]\$\d{2}\$.{53}$/.test(contrasena);
}

async function main() {
  let conexion;
  
  try {
    console.log('Conectando a la base de datos...');
    conexion = await mysql.createConnection({
      host: DB_HOST,
      port: DB_PORT,
      user: DB_USER,
      password: DB_PASSWORD,
      database: DB_NAME
    });
    
    console.log('Conectado. Leyendo usuarios...\n');
    
    const [usuarios] = await conexion.query(
      'SELECT id_usuario, nombre, correo, contrasena FROM USUARIO ORDER BY id_usuario'
    );
    
    if (usuarios.length === 0) {
      console.log('No hay usuarios en la base de datos.');
      return;
    }
    
    console.log(`Encontrados ${usuarios.length} usuarios.\n`);
    
    let migrados = 0;
    let omitidos = 0;
    
    for (const usuario of usuarios) {
      const { id_usuario, nombre, correo, contrasena } = usuario;
      
      if (esBcrypt(contrasena)) {
        console.log(`✓ ${correo} (${nombre}): Ya tiene bcrypt, omitido`);
        omitidos++;
        continue;
      }
      
      // Convertir a bcrypt
      const hash = await bcrypt.hash(contrasena, SALT_ROUNDS);
      await conexion.query(
        'UPDATE USUARIO SET contrasena = ? WHERE id_usuario = ?',
        [hash, id_usuario]
      );
      
      console.log(`✓ ${correo} (${nombre}): Contraseña migrada a bcrypt`);
      migrados++;
    }
    
    console.log(`\n=== Resumen ===`);
    console.log(`Total de usuarios: ${usuarios.length}`);
    console.log(`Migrados a bcrypt: ${migrados}`);
    console.log(`Ya estaban en bcrypt (omitidos): ${omitidos}`);
    console.log(`\nMigración completada exitosamente.`);
    
    if (migrados > 0) {
      console.log(`\nLas contraseñas originales en texto plano fueron reemplazadas.`);
      console.log(`Los usuarios pueden ingresar con sus contraseñas originales (ej: atlas2026).`);
    }
    
  } catch (error) {
    console.error('\n❌ Error durante la migración:');
    console.error(error.message);
    process.exit(1);
  } finally {
    if (conexion) {
      await conexion.end();
    }
  }
}

// Ejecutar
main();
