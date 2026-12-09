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
 * Lista turnos del entrenador
 */
async function listarTurnos(idUsuario, dia = null) {
  const entrenador = await entrenadoresRepository.getEntrenadorByUsuarioId(idUsuario);
  if (!entrenador) {
    throw new Error('Esta sesión no tiene entrenador');
  }

  if (dia) {
    return await agendaRepository.getTurnosByDia(entrenador.id_entrenador, dia);
  }
  return await agendaRepository.getTurnosByEntrenador(entrenador.id_entrenador);
}

/**
 * Elimina uno o múltiples turnos
 */
async function eliminarTurnos(ids) {
  if (!Array.isArray(ids) || ids.length === 0) {
    throw new Error('Debe especificar al menos un turno');
  }

  let eliminados = 0;
  for (const id of ids) {
    const result = await agendaRepository.deleteTurno(id);
    eliminados += result;
  }

  return { eliminados };
}

module.exports = {
  crearTurnos,
  listarTurnos,
  eliminarTurnos,
};
