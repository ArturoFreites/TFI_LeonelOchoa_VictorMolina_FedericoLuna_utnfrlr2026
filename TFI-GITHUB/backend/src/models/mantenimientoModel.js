/**
 * Modelo de mantenimiento: tareas del inicio (soltar horarios fijos, vencer consultas y mensajes).
 */
const db = require('../config/database');
const { diaCalendarioHoy } = require('../utils/dateHelpers');
const { parUsuarios } = require('../utils/parUsuarios');

/**
 * Lleva cada consulta al chat y borra consultas y mensajes de más de 7 días.
 * Se ejecuta al abrir el inicio, igual que el original.
 */
async function borrarConsultasVencidas() {
  const conexion = await db.getConnection();
  try {
    await conexion.beginTransaction();
    const [filas] = await conexion.query(
      'SELECT c.id_consulta, c.pregunta, c.respuesta, c.fecha, ' +
        'p.id_usuario AS id_practicante_usuario, e.id_usuario AS id_entrenador_usuario ' +
        'FROM CONSULTA c ' +
        'JOIN PRACTICANTE p ON p.id_practicante = c.id_practicante ' +
        'JOIN ENTRENADOR e ON e.id_entrenador = c.id_entrenador ' +
        'ORDER BY c.fecha ASC, c.id_consulta ASC'
    );
    for (const fila of filas) {
      const [a, b] = parUsuarios(fila.id_practicante_usuario, fila.id_entrenador_usuario);
      await conexion.query(
        'INSERT INTO MENSAJE (id_usuario_a, id_usuario_b, id_autor, texto, fecha) VALUES (?, ?, ?, ?, ?)',
        [a, b, fila.id_practicante_usuario, fila.pregunta, fila.fecha]
      );
      if (fila.respuesta) {
        await conexion.query(
          'INSERT INTO MENSAJE (id_usuario_a, id_usuario_b, id_autor, texto, fecha) VALUES (?, ?, ?, ?, ?)',
          [a, b, fila.id_entrenador_usuario, fila.respuesta, fila.fecha]
        );
      }
      await conexion.query('DELETE FROM CONSULTA WHERE id_consulta = ?', [fila.id_consulta]);
    }
    await conexion.query('DELETE FROM CONSULTA WHERE fecha < DATE_SUB(NOW(), INTERVAL 7 DAY)');
    await conexion.query('DELETE FROM MENSAJE WHERE fecha < DATE_SUB(NOW(), INTERVAL 7 DAY)');
    await conexion.commit();
  } catch (error) {
    await conexion.rollback();
    throw error;
  } finally {
    conexion.release();
  }
}

function diaDeHoy() {
  return ['domingo', 'lunes', 'martes', 'miercoles', 'jueves', 'viernes', 'sabado'][new Date().getDay()];
}

function minutosHora(hora) {
  const partes = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(String(hora || ''));
  if (!partes) return null;
  return Number(partes[1]) * 60 + Number(partes[2]);
}

/**
 * Copia los ejercicios de hoy y saca la asignación. Si hoy ya quedó anotado, no la toca.
 */
async function anotarRutinaDelDia(idPracticante) {
  const conexion = await db.getConnection();
  try {
    await conexion.beginTransaction();
    const [ya] = await conexion.query(
      'SELECT 1 FROM REGISTRO WHERE id_practicante = ? AND fecha = CURDATE() LIMIT 1 FOR UPDATE',
      [idPracticante]
    );
    if (ya.length > 0) {
      await conexion.rollback();
      return;
    }
    const [ejercicios] = await conexion.query(
      'SELECT r.nombre AS rutina, e.nombre AS ejercicio, re.orden, re.series, re.repeticiones ' +
        'FROM ASIGNACION a JOIN RUTINA r ON r.id_rutina = a.id_rutina ' +
        'JOIN RUTINA_EJERCICIO re ON re.id_rutina = r.id_rutina ' +
        'JOIN EJERCICIO e ON e.id_ejercicio = re.id_ejercicio ' +
        'WHERE a.id_practicante = ? ORDER BY r.nombre, re.orden FOR UPDATE',
      [idPracticante]
    );
    for (const fila of ejercicios) {
      await conexion.query(
        'INSERT INTO REGISTRO (id_practicante, fecha, rutina, ejercicio, orden, series, repeticiones) VALUES (?, CURDATE(), ?, ?, ?, ?, ?)',
        [idPracticante, fila.rutina, fila.ejercicio, fila.orden, fila.series, fila.repeticiones]
      );
    }
    await conexion.query('DELETE FROM ASIGNACION WHERE id_practicante = ?', [idPracticante]);
    await conexion.commit();
  } catch (error) {
    await conexion.rollback();
    throw error;
  } finally {
    conexion.release();
  }
}

/**
 * Al terminar la última hora de hoy, anota los ejercicios y saca las rutinas.
 * Si hoy no es el día del turno, la asignación sigue hasta ese día.
 */
async function cerrarRutinasDelDia() {
  const minutos = new Date().getHours() * 60 + new Date().getMinutes();
  const [personas] = await db.query('SELECT DISTINCT id_practicante FROM ASIGNACION');
  for (const persona of personas) {
    const [turnos] = await db.query(
      'SELECT TIME_FORMAT(COALESCE((' +
        'SELECT tr.hora FROM RECUPERACION r JOIN TURNO tr ON tr.id_turno = r.id_turno_recuperacion ' +
        'WHERE r.id_practicante = s.id_practicante AND r.id_turno = s.id_turno AND r.fecha = CURDATE()' +
        '), t.hora), \'%H:%i\') AS hora FROM SOLICITUD s JOIN TURNO t ON t.id_turno = s.id_turno ' +
        'WHERE s.id_practicante = ? AND s.estado IN (\'aceptada\', \'baja_pedida\') AND t.dia = ?',
      [persona.id_practicante, diaDeHoy()]
    );
    if (turnos.length === 0) continue;
    let ultima = -1;
    for (const fila of turnos) {
      const minuto = minutosHora(fila.hora);
      if (minuto !== null && minuto > ultima) ultima = minuto;
    }
    if (ultima < 0 || minutos < ultima + 60) continue;
    await anotarRutinaDelDia(persona.id_practicante);
  }
}

/**
 * Suelta el horario fijo si la ficha está inactiva o si este mes no tiene un cobro mayor que 0.
 * Antes anota la rutina del día, igual que el original.
 */
async function soltarHorariosFijos() {
  await cerrarRutinasDelDia();
  await db.query(
    'UPDATE SOLICITUD s JOIN PRACTICANTE p ON p.id_practicante = s.id_practicante ' +
      "SET s.estado = 'rechazada' WHERE s.estado IN ('aceptada', 'baja_pedida') AND (" +
      "p.estado = 'inactivo' OR NOT EXISTS (" +
      'SELECT 1 FROM MOVIMIENTO m WHERE m.id_practicante = p.id_practicante AND m.tipo = \'cobro\' AND m.monto > 0 ' +
      "AND m.fecha >= DATE_FORMAT(CURDATE(), '%Y-%m-01') " +
      "AND m.fecha < DATE_ADD(DATE_FORMAT(CURDATE(), '%Y-%m-01'), INTERVAL 1 MONTH)))"
  );
}

async function prepararInicio() {
  await borrarConsultasVencidas();
  await soltarHorariosFijos();
}

let diaReglasAplicadas = '';
let promesaReglasDelDia = null;

async function aplicarReglasDelDia() {
  const hoy = diaCalendarioHoy();
  if (diaReglasAplicadas === hoy) {
    return;
  }
  if (promesaReglasDelDia) {
    await promesaReglasDelDia;
    return;
  }
  promesaReglasDelDia = (async () => {
    try {
      await borrarConsultasVencidas();
      await soltarHorariosFijos();
      diaReglasAplicadas = hoy;
    } finally {
      promesaReglasDelDia = null;
    }
  })();
  await promesaReglasDelDia;
}

module.exports = {
  aplicarReglasDelDia,
  borrarConsultasVencidas,
  soltarHorariosFijos,
  cerrarRutinasDelDia,
  anotarRutinaDelDia,
  prepararInicio,
};