/**
 * Servicio de agenda (turnos)
 */
const agendaRepository = require('../repositories/agendaRepository');
const entrenadoresRepository = require('../repositories/entrenadoresRepository');
const { diaValido, horaValida, enteroPositivo } = require('../utils/validators');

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

  const entrenador = await entrenadoresRepository.getEntrenadorByUsuarioId(idUsuario);
  if (!entrenador) {
    throw new Error('Esta sesión no tiene entrenador');
  }

  // Verificar que todas las horas sean válidas
  for (const hora of horas) {
    if (!horaValida(hora)) {
      throw new Error(`Hora inválida: ${hora}`);
    }
  }

  const turnosCreados = [];
  for (const hora of horas) {
    const idTurno = await agendaRepository.createTurno(entrenador.id_entrenador, dia, hora, cupo, tipo);
    turnosCreados.push(idTurno);
  }

  return { turnosCreados };
}

/**
 * Lista turnos del entrenador con información de ocupación
 */
async function listarTurnos(idUsuario, dia = null) {
  const entrenador = await entrenadoresRepository.getEntrenadorByUsuarioId(idUsuario);
  if (!entrenador) {
    throw new Error('Esta sesión no tiene entrenador');
  }

  const db = require('../config/database');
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

  const entrenador = await entrenadoresRepository.getEntrenadorByUsuarioId(idUsuario);
  if (!entrenador) {
    throw new Error('Esta sesión no tiene entrenador');
  }

  const db = require('../config/database');
  const marcas = horas.map(() => '?').join(', ');
  const [result] = await db.query(
    `DELETE FROM TURNO WHERE id_entrenador = ? AND dia = ? AND TIME_FORMAT(hora, '%H:%i') IN (${marcas})`,
    [entrenador.id_entrenador, dia, ...horas]
  );

  return { eliminados: result.affectedRows };
}

/**
 * Obtiene las clases de hoy con turnos y practicantes aceptados (para tablero admin)
 */
async function getClasesDeHoy() {
  const diasSemana = ['domingo', 'lunes', 'martes', 'miercoles', 'jueves', 'viernes', 'sabado'];
  const hoy = new Date();
  const diaHoy = diasSemana[hoy.getDay()];
  
  const db = require('../config/database');
  
  // Obtener todos los turnos de hoy
  const [turnos] = await db.query(`
    SELECT 
      t.id_turno,
      TIME_FORMAT(t.hora, '%H:%i') AS hora,
      t.tipo,
      t.cupo,
      u.nombre AS entrenador,
      (SELECT COUNT(*) FROM SOLICITUD s WHERE s.id_turno = t.id_turno AND s.estado IN ('aceptada', 'baja_pedida')) AS aceptadas
    FROM TURNO t
    JOIN ENTRENADOR e ON e.id_entrenador = t.id_entrenador
    JOIN USUARIO u ON u.id_usuario = e.id_usuario
    WHERE t.dia = ?
    ORDER BY t.hora, u.nombre
  `, [diaHoy]);
  
  // Para cada turno, obtener los practicantes aceptados
  for (const turno of turnos) {
    const [practicantes] = await db.query(`
      SELECT u.nombre
      FROM SOLICITUD s
      JOIN PRACTICANTE p ON p.id_practicante = s.id_practicante
      JOIN USUARIO u ON u.id_usuario = p.id_usuario
      WHERE s.id_turno = ? AND s.estado IN ('aceptada', 'baja_pedida')
      ORDER BY u.nombre
    `, [turno.id_turno]);
    
    turno.practicantes = practicantes.map(p => p.nombre);
    turno.lugares = turno.cupo - turno.aceptadas;
    if (turno.lugares < 0) turno.lugares = 0;
  }
  
  return turnos;
}

module.exports = {
  crearTurnos,
  listarTurnos,
  eliminarTurnos,
  getClasesDeHoy,
};
