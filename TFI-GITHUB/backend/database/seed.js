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

    // Contraseña universal: atlas2026 (igual que cargar-datos-demo.js original)
    const hash = await bcrypt.hash('atlas2026', SALT_ROUNDS);

    // Admin
    await conexion.query(
      'INSERT INTO USUARIO (nombre, correo, contrasena, rol) VALUES (?, ?, ?, ?)',
      ['Administrador', 'admin@atlas.local', hash, 'administrador']
    );
    console.log('  ✅ Admin: admin@atlas.local / atlas2026');

    // Entrenadores (3 iniciales, patrón del original)
    const entrenadores = [];
    for (let i = 1; i <= 3; i++) {
      const nombre = `Prof. Entrenador ${i}`;
      const correo = `entrenador${String(i).padStart(3, '0')}@atlas.local`;
      
      const [usuarioResult] = await conexion.query(
        'INSERT INTO USUARIO (nombre, correo, contrasena, rol) VALUES (?, ?, ?, ?)',
        [nombre, correo, hash, 'entrenador']
      );
      
      const [entrenadorResult] = await conexion.query(
        'INSERT INTO ENTRENADOR (id_usuario) VALUES (?)',
        [usuarioResult.insertId]
      );
      entrenadores.push(entrenadorResult.insertId);
      
      console.log(`  ✅ Entrenador ${i}: ${correo} / atlas2026`);
    }

    // Practicantes (5 iniciales, patrón del original)
    for (let i = 1; i <= 5; i++) {
      const nombre = `Practicante ${i}`;
      const correo = `practicante${String(i).padStart(3, '0')}@atlas.local`;
      const idEntrenador = entrenadores[(i - 1) % entrenadores.length];
      const estado = i % 4 === 0 ? 'inactivo' : 'activo';
      
      const [usuarioResult] = await conexion.query(
        'INSERT INTO USUARIO (nombre, correo, contrasena, rol) VALUES (?, ?, ?, ?)',
        [nombre, correo, hash, 'practicante']
      );
      
      await conexion.query(
        'INSERT INTO PRACTICANTE (id_usuario, id_entrenador, estado) VALUES (?, ?, ?)',
        [usuarioResult.insertId, idEntrenador, estado]
      );
      
      console.log(`  ✅ Practicante ${i}: ${correo} / atlas2026`);
    }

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
    console.log('🔐 Usuarios demo (todos con contraseña: atlas2026):');
    console.log('   Admin:        admin@atlas.local');
    console.log('   Entrenadores: entrenador001@atlas.local, entrenador002@atlas.local, entrenador003@atlas.local');
    console.log('   Practicantes: practicante001@atlas.local ... practicante005@atlas.local\n');
    console.log('Ahora puedes iniciar el servidor con: npm start\n');

  } catch (error) {
    console.error('❌ Error al crear la base de datos:', error.message);
    process.exit(1);
  } finally {
    await conexion.end();
  }
}

crearBase();
