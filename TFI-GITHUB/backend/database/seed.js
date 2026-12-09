/**
 * Script de creación de base de datos y datos demo
 * Crea la estructura completa y usuarios demo con contraseñas hasheadas
 * Ejecutar: npm run crear-db
 */

require('dotenv').config();
const mysql = require('mysql2/promise');
const bcrypt = require('bcrypt');
const fs = require('fs');
const path = require('path');

const SALT_ROUNDS = 10;

async function crearBase() {
  console.log('🚀 Creando base de datos Atlas...\n');

  // Conectar sin especificar base de datos para poder crearla
  const conexion = await mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    multipleStatements: true,
  });

  try {
    // 1. Ejecutar el script SQL de estructura
    console.log('📝 Creando estructura de tablas...');
    const sqlFile = fs.readFileSync(path.join(__dirname, 'crear_base.sql'), 'utf8');
    await conexion.query(sqlFile);
    console.log('✅ Estructura creada\n');

    // 2. Cambiar a la base de datos recién creada
    await conexion.query('USE atlas');

    // 3. Insertar usuarios demo con contraseñas hasheadas
    console.log('📝 Creando usuarios demo...');

    // Admin
    const hashAdmin = await bcrypt.hash('atlas2026', SALT_ROUNDS);
    const [adminResult] = await conexion.query(
      'INSERT INTO USUARIO (nombre, correo, contrasena, rol) VALUES (?, ?, ?, ?)',
      ['Administrador', 'admin@atlas.local', hashAdmin, 'administrador']
    );
    console.log('  ✅ Admin: admin@atlas.local / atlas2026');

    // Entrenador demo
    const hashEntrenador = await bcrypt.hash('entrenador123', SALT_ROUNDS);
    const [entrenadorUsuarioResult] = await conexion.query(
      'INSERT INTO USUARIO (nombre, correo, contrasena, rol) VALUES (?, ?, ?, ?)',
      ['Juan Pérez', 'juan@atlas.local', hashEntrenador, 'entrenador']
    );
    const [entrenadorResult] = await conexion.query(
      'INSERT INTO ENTRENADOR (id_usuario) VALUES (?)',
      [entrenadorUsuarioResult.insertId]
    );
    const idEntrenador = entrenadorResult.insertId;
    console.log('  ✅ Entrenador: juan@atlas.local / entrenador123');

    // Practicante demo
    const hashPracticante = await bcrypt.hash('practicante123', SALT_ROUNDS);
    const [practicanteUsuarioResult] = await conexion.query(
      'INSERT INTO USUARIO (nombre, correo, contrasena, rol) VALUES (?, ?, ?, ?)',
      ['María García', 'maria@atlas.local', hashPracticante, 'practicante']
    );
    await conexion.query(
      'INSERT INTO PRACTICANTE (id_usuario, id_entrenador, estado) VALUES (?, ?, ?)',
      [practicanteUsuarioResult.insertId, idEntrenador, 'activo']
    );
    console.log('  ✅ Practicante: maria@atlas.local / practicante123');

    // 4. Insertar algunos ejercicios comunes
    console.log('\n📝 Creando ejercicios comunes...');
    const ejerciciosComunes = [
      ['Sentadilla trasera', 'Ejercicio compuesto para piernas y glúteos'],
      ['Press de banca', 'Ejercicio para pecho, hombros y tríceps'],
      ['Peso muerto convencional', 'Ejercicio compuesto de espalda y piernas'],
      ['Dominadas', 'Ejercicio para espalda y bíceps'],
      ['Press militar', 'Ejercicio para hombros y tríceps'],
    ];

    for (const [nombre, detalle] of ejerciciosComunes) {
      await conexion.query(
        'INSERT INTO EJERCICIO (id_entrenador, nombre, detalle) VALUES (NULL, ?, ?)',
        [nombre, detalle]
      );
    }
    console.log(`  ✅ ${ejerciciosComunes.length} ejercicios comunes creados\n`);

    console.log('✅ Base de datos creada exitosamente!\n');
    console.log('🔐 Usuarios demo:');
    console.log('   Admin:       admin@atlas.local / atlas2026');
    console.log('   Entrenador:  juan@atlas.local / entrenador123');
    console.log('   Practicante: maria@atlas.local / practicante123\n');
    console.log('Ahora puedes iniciar el servidor con: npm start\n');

  } catch (error) {
    console.error('❌ Error al crear la base de datos:', error.message);
    process.exit(1);
  } finally {
    await conexion.end();
  }
}

crearBase();
