/**
 * Servicio de solicitudes de horarios
 */
const solicitudesRepository = require('../repositories/solicitudesRepository');
const agendaRepository = require('../repositories/agendaRepository');
const practicantesService = require('./practicantesService');
const entrenadoresRepository = require('../repositories/entrenadoresRepository');
const practicantesRepository = require('../repositories/practicantesRepository');

/**
 * Crea una solicitud de horario (practicante)
 */
async function solicitarHorario(idPracticante, idTurno) {
  // Verificar que el practicante pueda reservar
  const puede = await practicantesService.puedeReservar(idPracticante);
  if (!puede.puede) {
    throw new Error(puede.razon);
  }

  // Verificar que el turno exista
  const turno = await agendaRepository.getTurnoById(idTurno);
  if (!turno) {
    throw new Error('El turno seleccionado no es válido');
  }

  // Verificar que no tenga ya una solicitud pendiente/aceptada en ese turno
  const tieneSolicitud = await solicitudesRepository.tieneSolicitudEnTurno(idPracticante, idTurno);
  if (tieneSolicitud) {
    throw new Error('Ya tenés una solicitud pendiente o aceptada para este turno');
  }

  const idSolicitud = await solicitudesRepository.createSolicitud(idPracticante, idTurno);
  return { idSolicitud };
}

/**
 * Lista solicitudes del entrenador
 */
async function listarSolicitudesEntrenador(idUsuario, estado = null) {
  const entrenador = await entrenadoresRepository.getEntrenadorByUsuarioId(idUsuario);
  if (!entrenador) {
    throw new Error('Esta sesión no tiene entrenador');
  }
  return await solicitudesRepository.getSolicitudesByEntrenador(entrenador.id_entrenador, estado);
}

/**
 * Lista solicitudes del practicante
 */
async function listarSolicitudesPracticante(idPracticante, estado = null) {
  return await solicitudesRepository.getSolicitudesByPracticante(idPracticante, estado);
}

/**
 * Acepta una solicitud (entrenador)
 */
async function aceptarSolicitud(idSolicitud) {
  const solicitud = await solicitudesRepository.getSolicitudById(idSolicitud);
  if (!solicitud) {
    throw new Error('Solicitud no encontrada');
  }

  if (solicitud.estado === 'aceptada') {
    throw new Error('Ese pedido ya estaba en ese estado');
  }

  // Verificar que haya cupo
  const turno = await agendaRepository.getTurnoById(solicitud.id_turno);
  const ocupados = await agendaRepository.getOcupacionTurno(solicitud.id_turno);

  if (ocupados >= turno.cupo) {
    throw new Error('No hay lugar. El pedido no cambió');
  }

  // Verificar que el practicante pueda reservar
  const practicante = await practicantesRepository.getPracticanteById(solicitud.id_practicante);
  if (!practicante) {
    throw new Error('Practicante no encontrado');
  }
  if (practicante.estado !== 'activo') {
    throw new Error('La ficha está inactiva');
  }
  if (!practicante.cuota_al_dia) {
    throw new Error('Falta la cuota de este mes');
  }

  await solicitudesRepository.updateEstadoSolicitud(idSolicitud, 'aceptada');
  return { success: true };
}

/**
 * Rechaza una solicitud (entrenador)
 */
async function rechazarSolicitud(idSolicitud) {
  const solicitud = await solicitudesRepository.getSolicitudById(idSolicitud);
  if (!solicitud) {
    throw new Error('Solicitud no encontrada');
  }

  if (solicitud.estado === 'rechazada') {
    throw new Error('Ese pedido ya estaba en ese estado');
  }

  await solicitudesRepository.updateEstadoSolicitud(idSolicitud, 'rechazada');
  return { success: true };
}

/**
 * Pide baja de un turno (practicante)
 */
async function pedirBaja(idSolicitud) {
  const solicitud = await solicitudesRepository.getSolicitudById(idSolicitud);
  if (!solicitud) {
    throw new Error('Solicitud no encontrada');
  }

  if (solicitud.estado !== 'aceptada') {
    throw new Error('Ese turno no está aceptado');
  }

  await solicitudesRepository.updateEstadoSolicitud(idSolicitud, 'baja_pedida');
  return { success: true };
}

/**
 * Acepta la baja (entrenador)
 */
async function aceptarBaja(idSolicitud) {
  const solicitud = await solicitudesRepository.getSolicitudById(idSolicitud);
  if (!solicitud) {
    throw new Error('Solicitud no encontrada');
  }

  if (solicitud.estado !== 'baja_pedida') {
    throw new Error('No hay baja pedida');
  }

  await solicitudesRepository.deleteSolicitud(idSolicitud);
  return { success: true };
}

/**
 * Rechaza la baja (entrenador)
 */
async function rechazarBaja(idSolicitud) {
  const solicitud = await solicitudesRepository.getSolicitudById(idSolicitud);
  if (!solicitud) {
    throw new Error('Solicitud no encontrada');
  }

  if (solicitud.estado !== 'baja_pedida') {
    throw new Error('No hay baja pedida');
  }

  await solicitudesRepository.updateEstadoSolicitud(idSolicitud, 'aceptada');
  return { success: true };
}

/**
 * Da de baja directamente (entrenador)
 */
async function darBaja(idSolicitud) {
  await solicitudesRepository.deleteSolicitud(idSolicitud);
  return { success: true };
}

module.exports = {
  solicitarHorario,
  listarSolicitudesEntrenador,
  listarSolicitudesPracticante,
  aceptarSolicitud,
  rechazarSolicitud,
  pedirBaja,
  aceptarBaja,
  rechazarBaja,
  darBaja,
};
