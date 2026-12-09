/**
 * Script de creación y seed de base de datos
 * Reproduce exactamente los datos demo originales del proyecto:
 * - 1 admin: Administrador / admin@atlas.local
 * - 12 entrenadores: Prof. + nombreDe(i+40) / entrenador001..012@atlas.local, cada uno con 3 turnos de mañana
 * - 300 practicantes: nombreDe(i) / practicante001..300@atlas.local, asignados round-robin, con cobros
 * - 62 ejercicios comunes de ejercicios_comunes.sql
 */

const mysql = require('mysql2/promise');
const bcrypt = require('bcrypt');
const fs = require('fs');
const path = require('path');
require('dotenv').config();

const DB_HOST = process.env.DB_HOST || 'localhost';
const DB_PORT = process.env.DB_PORT || 3306;
const DB_USER = process.env.DB_USER || 'atlas';
const DB_PASSWORD = process.env.DB_PASSWORD || 'atlas';
const DB_NAME = process.env.DB_NAME || 'atlas';

const PASS = 'atlas2026';
const META_ENTRENADORES = 12;
const META_PRACTICANTES = 300;
const CUOTA = 15000;

// Nombres y apellidos originales
const nombres = [
  'Ana', 'Bruno', 'Carla', 'Diego', 'Elena', 'Facundo', 'Gina', 'Hugo', 'Iris', 'Julián',
  'Karen', 'Luis', 'Mara', 'Nicolás', 'Olga', 'Pablo', 'Quimey', 'Rosa', 'Santiago', 'Tania',
  'Ulises', 'Valentina', 'Walter', 'Ximena', 'Yago', 'Zoe', 'Agustín', 'Belén', 'Ciro', 'Delfina',
  'Emilia', 'Franco', 'Guillermina', 'Hernán', 'Inés', 'Joaquín', 'Kiara', 'Lautaro', 'Milagros', 'Nahuel'
];

const apellidos = [
  'Acosta', 'Benítez', 'Castro', 'Domínguez', 'Espinoza', 'Fernández', 'Giménez', 'Herrera', 'Ibáñez', 'Juárez',
  'Kaufman', 'López', 'Méndez', 'Núñez', 'Ortiz', 'Paz', 'Quiroga', 'Ríos', 'Sosa', 'Torres',
  'Urrutia', 'Vega', 'Wong', 'Yáñez', 'Zárate', 'Alonso', 'Bustos', 'Correa', 'Díaz', 'Etcheverry'
];

const dias = ['lunes', 'martes', 'miercoles', 'jueves', 'viernes', 'sabado'];

function nombreDe(i) {
  return nombres[i % nombres.length] + ' ' + apellidos[Math.floor(i / nombres.length) % apellidos.length];
}

function correoDe(prefijo, i) {
  return prefijo + String(i).padStart(3, '0') + '@atlas.local';
}

// 62 ejercicios comunes originales
const ejerciciosComunes = [
  ['Sentadilla trasera', 'Barra sobre la espalda, bajada hasta que el muslo quede paralelo al piso.'],
  ['Sentadilla frontal', 'Barra al frente, sobre los hombros, con el torso erguido.'],
  ['Sentadilla goblet', 'Una mancuerna o pesa rusa sostenida contra el pecho.'],
  ['Peso muerto convencional', 'Barra desde el piso, agarre al ancho de los hombros.'],
  ['Peso muerto sumo', 'Pies abiertos y agarre por dentro de las piernas.'],
  ['Peso muerto rumano', 'Barra baja con las piernas casi extendidas, hasta sentir el femoral.'],
  ['Press de banca', 'Barra en banco plano, desde el pecho hasta los brazos extendidos.'],
  ['Press de banca con agarre cerrado', 'Igual que la banca, con las manos más juntas.'],
  ['Press militar', 'Barra desde los hombros hasta arriba, de pie.'],
  ['Arranque', 'La barra va del piso a los brazos extendidos sobre la cabeza en un solo movimiento.'],
  ['Cargada', 'La barra va del piso a los hombros en un solo movimiento.'],
  ['Envión', 'Desde los hombros, la barra sube a los brazos extendidos con un segundo impulso de piernas.'],
  ['Tirón de arranque', 'Primera parte del arranque: del piso hasta la cadera, sin recibir la barra.'],
  ['Tirón de cargada', 'Primera parte de la cargada: del piso hasta la cadera, sin recibir la barra.'],
  ['Press inclinado con barra', 'Banca inclinada, barra desde el pecho alto.'],
  ['Press declinado con barra', 'Banca declinada, énfasis en la parte baja del pecho.'],
  ['Press plano con mancuernas', 'Igual que la banca, una mancuerna en cada mano.'],
  ['Press inclinado con mancuernas', 'Banco inclinado, mancuernas desde los hombros.'],
  ['Aperturas con mancuernas', 'Brazos abiertos en banco plano, codos levemente flexionados.'],
  ['Fondos en paralelas', 'El cuerpo baja entre dos barras, con el torso un poco inclinado.'],
  ['Remo con barra', 'Torso inclinado, la barra sube hacia el abdomen.'],
  ['Remo Pendlay', 'La barra sale del piso en cada repetición, con la espalda paralela al suelo.'],
  ['Remo con mancuerna', 'Una mano apoyada en el banco, la mancuerna sube hacia la cadera.'],
  ['Remo al mentón', 'Barra sube por delante del cuerpo hasta la altura del mentón.'],
  ['Dominadas', 'Colgado de una barra fija, el mentón pasa la barra.'],
  ['Dominadas supinas', 'Igual que las dominadas, con las palmas hacia el cuerpo.'],
  ['Peso muerto desde soportes', 'La barra sale de los soportes, por encima de la rodilla.'],
  ['Encogimientos con barra', 'Barra en las manos, los hombros suben hacia las orejas.'],
  ['Press militar sentado', 'Barra desde los hombros, sentado en banco con respaldo.'],
  ['Press con mancuernas sentado', 'Una mancuerna en cada mano, desde los hombros hacia arriba.'],
  ['Press Arnold', 'Mancuernas que giran mientras suben, de palmas al cuerpo a palmas al frente.'],
  ['Elevaciones laterales', 'Mancuernas que suben hasta la altura de los hombros, brazos a los costados.'],
  ['Elevaciones frontales', 'Mancuernas o disco que suben al frente hasta la altura de los hombros.'],
  ['Pájaros', 'Torso inclinado, mancuernas que abren hacia atrás para la parte posterior del hombro.'],
  ['Sentadilla búlgara', 'Un pie atrás, apoyado en un banco, y la otra pierna baja en sentadilla.'],
  ['Zancadas con mancuernas', 'Paso largo al frente, la rodilla de atrás baja hacia el piso.'],
  ['Zancadas caminando', 'Zancadas seguidas, avanzando con cada paso.'],
  ['Paso al cajón', 'Un pie sube a un cajón y el cuerpo se incorpora arriba.'],
  ['Hip thrust', 'Espalda apoyada en un banco, la barra sobre la cadera sube hasta extenderla.'],
  ['Puente de glúteo', 'Acostado, la cadera sube del piso sin barra o con un disco.'],
  ['Buenos días', 'Barra en la espalda, el torso baja al frente con las piernas casi extendidas.'],
  ['Sentadilla con salto', 'Sentadilla sin carga y un salto al extender las piernas.'],
  ['Gemelos de pie', 'Barra en la espalda, las pantorrillas suben sobre un escalón.'],
  ['Gemelos sentado', 'Sentado, una mancuerna sobre cada rodilla, los talones suben.'],
  ['Curl con barra', 'Barra recta, los codos fijos, la barra sube hacia los hombros.'],
  ['Curl con barra Z', 'Igual que el curl, con barra zigzagueante.'],
  ['Curl con mancuernas', 'Una mancuerna por brazo, alternando o juntas.'],
  ['Curl martillo', 'Mancuernas con las palmas enfrentadas.'],
  ['Curl concentrado', 'Sentado, el codo apoyado en el muslo, una mancuerna.'],
  ['Press francés', 'Acostado, la barra baja hacia la frente con los codos fijos.'],
  ['Extensión de tríceps sobre la cabeza', 'Una mancuerna baja por detrás de la cabeza.'],
  ['Patada de tríceps', 'Torso inclinado, el antebrazo se extiende hacia atrás.'],
  ['Fondos en banco', 'Manos en un banco detrás del cuerpo, los codos bajan y suben.'],
  ['Plancha', 'Apoyo en antebrazos y puntas de pie, el cuerpo queda recto.'],
  ['Plancha lateral', 'Apoyo en un antebrazo, el cuerpo de costado.'],
  ['Abdominal corto', 'Acostado, los hombros se despegan del piso.'],
  ['Elevación de piernas', 'Acostado o colgado, las piernas suben juntas.'],
  ['Giro ruso', 'Sentado, un disco pasa de un lado al otro del torso.'],
  ['Insecto muerto', 'Acostado, un brazo y la pierna contraria se extienden sin arquear la espalda.'],
  ['Escaladores', 'En posición de plancha alta, las rodillas van al pecho de a una.'],
  ['Paseo del granjero', 'Una mancuerna pesada en cada mano, caminando erguido.'],
  ['Acarreo de valija', 'Una sola mancuerna a un costado, caminando sin inclinarse.']
];

(async () => {
  console.log('🚀 Creando base de datos Atlas...\n');
  
  // Hashear la contraseña una vez para reusar
  const hashedPassword = await bcrypt.hash(PASS, 10);
  
  // Conexión sin seleccionar base de datos
  let conexion = await mysql.createConnection({
    host: DB_HOST,
    port: DB_PORT,
    user: DB_USER,
    password: DB_PASSWORD,
    multipleStatements: true
  });

  try {
    // Crear base de datos si no existe
    await conexion.query(`CREATE DATABASE IF NOT EXISTS ${DB_NAME} CHARACTER SET utf8mb4 COLLATE utf8mb4_spanish_ci`);
    await conexion.query(`USE ${DB_NAME}`);
    
    console.log('📝 Creando estructura de tablas...');
    
    // Leer y ejecutar crear_tablas.sql
    const sqlPath = path.join(__dirname, '..', 'sql', 'crear_tablas.sql');
    if (fs.existsSync(sqlPath)) {
      const sql = fs.readFileSync(sqlPath, 'utf8');
      // Remover el CREATE DATABASE y USE inicial
      const sqlLimpio = sql.replace(/CREATE DATABASE.*?;/gi, '').replace(/USE.*?;/gi, '');
      await conexion.query(sqlLimpio);
    } else {
      // Si no existe el archivo, crear las tablas manualmente
      await conexion.query(`
        DROP TABLE IF EXISTS ASIGNACION_RUTINA;
        DROP TABLE IF EXISTS EJERCICIO_RUTINA;
        DROP TABLE IF EXISTS RUTINA;
        DROP TABLE IF EXISTS EJERCICIO;
        DROP TABLE IF EXISTS RECUPERACION;
        DROP TABLE IF EXISTS CONSULTA;
        DROP TABLE IF EXISTS MENSAJE;
        DROP TABLE IF EXISTS MOVIMIENTO;
        DROP TABLE IF EXISTS SOLICITUD;
        DROP TABLE IF EXISTS TURNO;
        DROP TABLE IF EXISTS PRACTICANTE;
        DROP TABLE IF EXISTS ENTRENADOR;
        DROP TABLE IF EXISTS USUARIO;
        
        CREATE TABLE USUARIO (
          id_usuario INT NOT NULL AUTO_INCREMENT,
          nombre VARCHAR(80) NOT NULL,
          correo VARCHAR(120) NOT NULL,
          contrasena VARCHAR(80) NOT NULL,
          rol ENUM('administrador', 'entrenador', 'practicante') NOT NULL,
          PRIMARY KEY (id_usuario),
          UNIQUE KEY correo_unico (correo)
        );
        
        CREATE TABLE ENTRENADOR (
          id_entrenador INT NOT NULL AUTO_INCREMENT,
          id_usuario INT NOT NULL,
          PRIMARY KEY (id_entrenador),
          UNIQUE KEY usuario_entrenador (id_usuario),
          CONSTRAINT fk_entrenador_usuario FOREIGN KEY (id_usuario) REFERENCES USUARIO (id_usuario)
        );
        
        CREATE TABLE PRACTICANTE (
          id_practicante INT NOT NULL AUTO_INCREMENT,
          id_usuario INT NOT NULL,
          id_entrenador INT NOT NULL,
          estado ENUM('activo', 'inactivo') NOT NULL,
          cuota_al_dia TINYINT(1) NOT NULL DEFAULT 0,
          PRIMARY KEY (id_practicante),
          UNIQUE KEY usuario_practicante (id_usuario),
          CONSTRAINT fk_practicante_usuario FOREIGN KEY (id_usuario) REFERENCES USUARIO (id_usuario),
          CONSTRAINT fk_practicante_entrenador FOREIGN KEY (id_entrenador) REFERENCES ENTRENADOR (id_entrenador)
        );
        
        CREATE TABLE TURNO (
          id_turno INT NOT NULL AUTO_INCREMENT,
          id_entrenador INT NOT NULL,
          dia VARCHAR(12) NOT NULL,
          hora TIME NOT NULL,
          cupo INT NOT NULL,
          tipo ENUM('libre', 'con entrenador') NOT NULL,
          PRIMARY KEY (id_turno),
          CONSTRAINT fk_turno_entrenador FOREIGN KEY (id_entrenador) REFERENCES ENTRENADOR (id_entrenador)
        );
        
        CREATE TABLE SOLICITUD (
          id_solicitud INT NOT NULL AUTO_INCREMENT,
          id_practicante INT NOT NULL,
          id_turno INT NOT NULL,
          estado ENUM('pendiente', 'aceptada', 'rechazada', 'baja_pedida') NOT NULL DEFAULT 'pendiente',
          PRIMARY KEY (id_solicitud),
          CONSTRAINT fk_solicitud_practicante FOREIGN KEY (id_practicante) REFERENCES PRACTICANTE (id_practicante),
          CONSTRAINT fk_solicitud_turno FOREIGN KEY (id_turno) REFERENCES TURNO (id_turno)
        );
        
        CREATE TABLE MOVIMIENTO (
          id_movimiento INT NOT NULL AUTO_INCREMENT,
          id_usuario INT NOT NULL,
          id_practicante INT NOT NULL,
          fecha DATE NOT NULL,
          concepto VARCHAR(80) NOT NULL,
          monto DECIMAL(10, 2) NOT NULL,
          metodo_pago ENUM('efectivo', 'transferencia', 'debito', 'credito', 'mercado pago') NULL,
          tipo ENUM('cobro', 'pago', 'descuento', 'ajuste') NOT NULL DEFAULT 'cobro',
          PRIMARY KEY (id_movimiento),
          CONSTRAINT fk_movimiento_usuario FOREIGN KEY (id_usuario) REFERENCES USUARIO (id_usuario),
          CONSTRAINT fk_movimiento_practicante FOREIGN KEY (id_practicante) REFERENCES PRACTICANTE (id_practicante)
        );
        
        CREATE TABLE MENSAJE (
          id_mensaje INT NOT NULL AUTO_INCREMENT,
          id_usuario_a INT NOT NULL,
          id_usuario_b INT NOT NULL,
          id_autor INT NOT NULL,
          texto TEXT NOT NULL,
          fecha TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
          PRIMARY KEY (id_mensaje),
          CONSTRAINT fk_mensaje_a FOREIGN KEY (id_usuario_a) REFERENCES USUARIO (id_usuario),
          CONSTRAINT fk_mensaje_b FOREIGN KEY (id_usuario_b) REFERENCES USUARIO (id_usuario),
          CONSTRAINT fk_mensaje_autor FOREIGN KEY (id_autor) REFERENCES USUARIO (id_usuario)
        );
        
        CREATE TABLE CONSULTA (
          id_consulta INT NOT NULL AUTO_INCREMENT,
          id_practicante INT NOT NULL,
          id_entrenador INT NOT NULL,
          consulta TEXT NOT NULL,
          respuesta TEXT NULL,
          fecha_consulta TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
          fecha_respuesta TIMESTAMP NULL,
          PRIMARY KEY (id_consulta),
          CONSTRAINT fk_consulta_practicante FOREIGN KEY (id_practicante) REFERENCES PRACTICANTE (id_practicante),
          CONSTRAINT fk_consulta_entrenador FOREIGN KEY (id_entrenador) REFERENCES ENTRENADOR (id_entrenador)
        );
        
        CREATE TABLE RECUPERACION (
          id_recuperacion INT NOT NULL AUTO_INCREMENT,
          id_practicante INT NOT NULL,
          id_turno INT NOT NULL,
          id_turno_nuevo INT NOT NULL,
          fecha DATE NOT NULL,
          motivo VARCHAR(255) NOT NULL,
          PRIMARY KEY (id_recuperacion),
          CONSTRAINT fk_recuperacion_practicante FOREIGN KEY (id_practicante) REFERENCES PRACTICANTE (id_practicante),
          CONSTRAINT fk_recuperacion_turno FOREIGN KEY (id_turno) REFERENCES TURNO (id_turno),
          CONSTRAINT fk_recuperacion_turno_nuevo FOREIGN KEY (id_turno_nuevo) REFERENCES TURNO (id_turno)
        );
        
        CREATE TABLE EJERCICIO (
          id_ejercicio INT NOT NULL AUTO_INCREMENT,
          id_entrenador INT NULL,
          nombre VARCHAR(120) NOT NULL,
          detalle TEXT NULL,
          PRIMARY KEY (id_ejercicio),
          CONSTRAINT fk_ejercicio_entrenador FOREIGN KEY (id_entrenador) REFERENCES ENTRENADOR (id_entrenador)
        );
        
        CREATE TABLE RUTINA (
          id_rutina INT NOT NULL AUTO_INCREMENT,
          id_entrenador INT NOT NULL,
          nombre VARCHAR(120) NOT NULL,
          PRIMARY KEY (id_rutina),
          CONSTRAINT fk_rutina_entrenador FOREIGN KEY (id_entrenador) REFERENCES ENTRENADOR (id_entrenador)
        );
        
        CREATE TABLE EJERCICIO_RUTINA (
          id_ejercicio_rutina INT NOT NULL AUTO_INCREMENT,
          id_rutina INT NOT NULL,
          id_ejercicio INT NOT NULL,
          orden INT NOT NULL,
          PRIMARY KEY (id_ejercicio_rutina),
          CONSTRAINT fk_ejercicio_rutina_rutina FOREIGN KEY (id_rutina) REFERENCES RUTINA (id_rutina),
          CONSTRAINT fk_ejercicio_rutina_ejercicio FOREIGN KEY (id_ejercicio) REFERENCES EJERCICIO (id_ejercicio)
        );
        
        CREATE TABLE ASIGNACION_RUTINA (
          id_asignacion INT NOT NULL AUTO_INCREMENT,
          id_practicante INT NOT NULL,
          id_rutina INT NOT NULL,
          PRIMARY KEY (id_asignacion),
          CONSTRAINT fk_asignacion_practicante FOREIGN KEY (id_practicante) REFERENCES PRACTICANTE (id_practicante),
          CONSTRAINT fk_asignacion_rutina FOREIGN KEY (id_rutina) REFERENCES RUTINA (id_rutina)
        );
      `);
    }
    
    console.log('✅ Estructura creada\n');
    
    await conexion.beginTransaction();
    
    // Crear admin
    console.log('📝 Creando usuarios demo...');
    const [adminResult] = await conexion.query(
      'INSERT INTO USUARIO (nombre, correo, contrasena, rol) VALUES (?, ?, ?, ?)',
      ['Administrador', 'admin@atlas.local', hashedPassword, 'administrador']
    );
    const idAdmin = adminResult.insertId;
    console.log('  ✅ Admin: admin@atlas.local / atlas2026');
    
    // Crear 12 entrenadores
    const idsEntrenador = [];
    for (let i = 1; i <= META_ENTRENADORES; i++) {
      const nombre = 'Prof. ' + nombreDe(i + 40);
      const correo = correoDe('entrenador', i);
      
      const [userResult] = await conexion.query(
        'INSERT INTO USUARIO (nombre, correo, contrasena, rol) VALUES (?, ?, ?, ?)',
        [nombre, correo, hashedPassword, 'entrenador']
      );
      
      const [entResult] = await conexion.query(
        'INSERT INTO ENTRENADOR (id_usuario) VALUES (?)',
        [userResult.insertId]
      );
      
      idsEntrenador.push(entResult.insertId);
      
      // Tres turnos de la mañana (8-10h)
      for (let h = 8; h <= 10; h += 1) {
        const diaIndex = (entResult.insertId + h) % dias.length;
        await conexion.query(
          'INSERT INTO TURNO (id_entrenador, dia, hora, cupo, tipo) VALUES (?, ?, ?, ?, ?)',
          [entResult.insertId, dias[diaIndex], String(h).padStart(2, '0') + ':00:00', 8, 'con entrenador']
        );
      }
      
      console.log(`  ✅ Entrenador ${i}: ${correo} / atlas2026`);
    }
    
    // Crear 300 practicantes
    const metodos = ['efectivo', 'transferencia', 'debito', 'credito', 'mercado pago'];
    
    for (let i = 1; i <= META_PRACTICANTES; i++) {
      const nombre = nombreDe(i);
      const correo = correoDe('practicante', i);
      const idEntrenador = idsEntrenador[(i - 1) % idsEntrenador.length];
      const estado = i % 17 === 0 ? 'inactivo' : 'activo';
      
      const [userResult] = await conexion.query(
        'INSERT INTO USUARIO (nombre, correo, contrasena, rol) VALUES (?, ?, ?, ?)',
        [nombre, correo, hashedPassword, 'practicante']
      );
      
      const [pracResult] = await conexion.query(
        'INSERT INTO PRACTICANTE (id_usuario, id_entrenador, estado, cuota_al_dia) VALUES (?, ?, ?, 0)',
        [userResult.insertId, idEntrenador, estado]
      );
      
      // Cobro del mes anterior (última cuota)
      const metodo = metodos[i % metodos.length];
      await conexion.query(
        "INSERT INTO MOVIMIENTO (id_usuario, id_practicante, fecha, concepto, monto, metodo_pago, tipo) VALUES (?, ?, DATE_SUB(DATE_FORMAT(CURDATE(), '%Y-%m-01'), INTERVAL 1 DAY), ?, ?, ?, ?)",
        [idAdmin, pracResult.insertId, 'Cuota', CUOTA, metodo, 'cobro']
      );
      
      // Cobro de este mes (solo para activos donde i % 5 != 0)
      if (estado === 'activo' && i % 5 !== 0) {
        await conexion.query(
          "INSERT INTO MOVIMIENTO (id_usuario, id_practicante, fecha, concepto, monto, metodo_pago, tipo) VALUES (?, ?, CURDATE(), ?, ?, ?, ?)",
          [idAdmin, pracResult.insertId, 'Cuota', CUOTA, metodo, 'cobro']
        );
        await conexion.query(
          'UPDATE PRACTICANTE SET cuota_al_dia = 1 WHERE id_practicante = ?',
          [pracResult.insertId]
        );
      }
      
      if (i % 50 === 0) {
        console.log(`  ✅ Practicantes 1-${i}: practicante001..${String(i).padStart(3, '0')}@atlas.local / atlas2026`);
      }
    }
    
    console.log(`  ✅ Todos los practicantes creados (1-300)\n`);
    
    // Crear ejercicios comunes
    console.log('📝 Creando ejercicios comunes...');
    for (const [nombre, detalle] of ejerciciosComunes) {
      await conexion.query(
        'INSERT INTO EJERCICIO (id_entrenador, nombre, detalle) SELECT NULL, ?, ? WHERE NOT EXISTS (SELECT 1 FROM EJERCICIO WHERE id_entrenador IS NULL AND nombre = ?)',
        [nombre, detalle, nombre]
      );
    }
    console.log(`  ✅ ${ejerciciosComunes.length} ejercicios comunes creados\n`);
    
    await conexion.commit();
    
    // Verificar conteos finales
    const [[usuariosFinal]] = await conexion.query('SELECT COUNT(*) AS n FROM USUARIO');
    const [[entrenadoresFinal]] = await conexion.query('SELECT COUNT(*) AS n FROM ENTRENADOR');
    const [[practicantesFinal]] = await conexion.query('SELECT COUNT(*) AS n FROM PRACTICANTE');
    const [[turnosFinal]] = await conexion.query('SELECT COUNT(*) AS n FROM TURNO');
    const [[ejerciciosFinal]] = await conexion.query('SELECT COUNT(*) AS n FROM EJERCICIO WHERE id_entrenador IS NULL');
    const [[cobrosFinal]] = await conexion.query('SELECT COUNT(*) AS n FROM MOVIMIENTO');
    
    console.log('✅ Base de datos creada exitosamente!\n');
    console.log('📊 Resumen:');
    console.log(`   Usuarios: ${usuariosFinal.n} (1 admin + 12 entrenadores + 300 practicantes)`);
    console.log(`   Entrenadores: ${entrenadoresFinal.n}`);
    console.log(`   Practicantes: ${practicantesFinal.n}`);
    console.log(`   Turnos: ${turnosFinal.n} (3 por entrenador)`);
    console.log(`   Ejercicios comunes: ${ejerciciosFinal.n}`);
    console.log(`   Cobros registrados: ${cobrosFinal.n}\n`);
    console.log('🔐 Usuarios demo (todos con contraseña: atlas2026):');
    console.log('   Admin:        admin@atlas.local (nombre: Administrador)');
    console.log('   Entrenadores: entrenador001..012@atlas.local');
    console.log('   Practicantes: practicante001..300@atlas.local\n');
    console.log('💡 Puedes ingresar con el correo o el nombre de usuario.\n');
    console.log('Ahora puedes iniciar el servidor con: npm start\n');
    
  } catch (error) {
    await conexion.rollback();
    console.error('❌ Error:', error);
    process.exitCode = 1;
  } finally {
    await conexion.end();
  }
})();
