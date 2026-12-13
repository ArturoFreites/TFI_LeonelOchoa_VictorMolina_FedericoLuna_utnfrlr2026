/**
 * Modelo de agenda (turnos del entrenador) — acceso a datos y lógica de negocio.
 */
const db = require('../config/database');
const entrenadoresModel = require('./entrenadoresModel');
const { diaValido, horaValida, enteroPositivo } = require('../utils/validators');

async function createTurno(idEntrenador, dia, hora, cupo, tipo) {
  const [result] = await db.query(
    'INSERT INTO TURNO (id_entrenador, dia, hora, cupo, tipo) VALUES (?, ?, ?, ?, ?)',
    [idEntrenador, dia, hora, cupo, tipo]
  );
  return result.insertId;
}

async function getTurnosByEntrenador(idEntrenador) {
  const [rows] = await db.query(
    'SELECT id_turno, dia, hora, cupo, tipo FROM TURNO WHERE id_entrenador = ? ORDER BY FIELD(dia, "lunes", "martes", "miercoles", "jueves", "viernes", "sabado", "domingo"), hora',
    [idEntrenador]
  );
  return rows;
}

async function getTurnosByDia(idEntrenador, dia) {
  const [rows] = await db.query(
    'SELECT id_turno, hora, cupo, tipo FROM TURNO WHERE id_entrenador = ? AND dia = ? ORDER BY hora',
    [idEntrenador, dia]
  );
  return rows;
}

async function getTurnoById(idTurno) {
  const [rows] = await db.query(
    'SELECT id_turno, id_entrenador, dia, hora, cupo, tipo FROM TURNO WHERE id_turno = ?',
    [idTurno]
  );
  return rows[0] || null;
}

async function deleteTurno(idTurno) {
  const [result] = await db.query('DELETE FROM TURNO WHERE id_turno = ?', [idTurno]);
  return result.affectedRows;
}

/**
 * Cuenta las solicitudes aceptadas o con baja_pedida en un turno (ocupación)
 */
async function getOcupacionTurno(idTurno) {
  const [rows] = await db.query(
    "SELECT COUNT(*) as ocupados FROM SOLICITUD WHERE id_turno = ? AND estado IN ('aceptada', 'baja_pedida')",
    [idTurno]
  );
  return rows[0].ocupados;
}

/**
 * Crea uno o múltiples turnos
 */
async function crearTurnos(idUsuario, dia, horas, cupo, tipo) {
  if (!diaValido(dia)) {
    throw new Error('El día no es válido');
  }
  if (!Array.isArray(horas) || horas.length === 0) {
    throw new Error('Elegí al menos una hora');
  }
  if (!enteroPositivo(cupo)) {
    throw new Error('El cupo debe ser mayor a 0');
  }
  if (!['libre', 'con entrenador'].includes(tipo)) {
    throw new Error('El tipo debe ser libre o con entrenador');
  }

  const entrenador = await entrenadoresModel.getEntrenadorByUsuarioId(idUsuario);
  if (!entrenador) {
    throw new Error('Esta sesión no tiene entrenador');
  }

  for (const hora of horas) {
    if (!horaValida(hora)) {
      throw new Error(`Hora inválida: ${hora}`);
    }
  }

  const turnosCreados = [];
  for (const hora of horas) {
    const idTurno = await createTurno(entrenador.id_entrenador, dia, hora, cupo, tipo);
    turnosCreados.push(idTurno);
  }

  return { turnosCreados };
}

/**
 * Lista turnos del entrenador con información de ocupación
 */
async function listarTurnos(idUsuario, dia = null) {
  const entrenador = await entrenadoresModel.getEntrenadorByUsuarioId(idUsuario);
  if (!entrenador) {
    throw new Error('Esta sesión no tiene entrenador');
  }

  const [rows] = await db.query(`
    SELECT 
      t.id_turno,
      t.dia,
      TIME_FORMAT(t.hora, '%H:%i') AS hora,
      t.cupo,
      t.tipo,
      (SELECT COUNT(*) FROM SOLICITUD s WHERE s.id_turno = t.id_turno AND s.estado IN ('aceptada', 'baja_pedida')) AS aceptadas
    FROM TURNO t
    WHERE t.id_entrenador = ?${dia ? ' AND t.dia = ?' : ''}
    ORDER BY FIELD(t.dia, 'lunes', 'martes', 'miercoles', 'jueves', 'viernes', 'sabado', 'domingo'), t.hora
  `, dia ? [entrenador.id_entrenador, dia] : [entrenador.id_entrenador]);
  
  return rows;
}

/**
 * Elimina turnos por día y horas
 */
async function eliminarTurnos(idUsuario, dia, horas) {
  if (!diaValido(dia)) {
    throw new Error('El día no es válido');
  }
  if (!Array.isArray(horas) || horas.length === 0) {
    throw new Error('Elegí al menos una hora');
  }

  const entrenador = await entrenadoresModel.getEntrenadorByUsuarioId(idUsuario);
  if (!entrenador) {
    throw new Error('Esta sesión no tiene entrenador');
  }

  const marcas = horas.map(() => '?').join(', ');
  const [result] = await db.query(
    `DELETE FROM TURNO WHERE id_entrenador = ? AND dia = ? AND TIME_FORMAT(hora, '%H:%i') IN (${marcas})`,
    [entrenador.id_entrenador, dia, ...horas]
  );

  return { eliminados: result.affectedRows };
}

module.exports = {
  createTurno,
  getTurnosByEntrenador,
  getTurnosByDia,
  getTurnoById,
  deleteTurno,
  getOcupacionTurno,
  crearTurnos,
  listarTurnos,
  eliminarTurnos,
};
