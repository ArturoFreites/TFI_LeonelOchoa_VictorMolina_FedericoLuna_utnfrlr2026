/**
 * Servicio de solicitudes de horarios
 */
const solicitudesRepository = require('../repositories/solicitudesRepository');
const agendaRepository = require('../repositories/agendaRepository');
const practicantesService = require('./practicantesService');
const entrenadoresRepository = require('../repositories/entrenadoresRepository');
const practicantesRepository = require('../repositories/practicantesRepository');
const db = require('../config/database');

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
 * Crea múltiples solicitudes de horario (practicante)
 */
async function solicitarHorarios(idPracticante, idsTurnos) {
  if (!Array.isArray(idsTurnos) || idsTurnos.length === 0) {
    throw new Error('Elegí al menos un horario');
  }

  // Verificar que el practicante pueda reservar
  const puede = await practicantesService.puedeReservar(idPracticante);
  if (!puede.puede) {
    throw new Error(puede.razon);
  }

  const db = require('../config/database');
  const guardadas = [];
  let falla = '';
  const horasOcupadas = new Set();

  // Obtener horas ya ocupadas
  const [ocupadas] = await db.query(`
    SELECT t.dia, TIME_FORMAT(t.hora, '%H:%i') AS hora
    FROM SOLICITUD s
    JOIN TURNO t ON t.id_turno = s.id_turno
    WHERE s.id_practicante = ? AND s.estado IN ('pendiente', 'aceptada', 'baja_pedida')
  `, [idPracticante]);
  
  ocupadas.forEach(fila => {
    horasOcupadas.add(`${fila.dia}|${fila.hora}`);
  });

  for (const idTurno of idsTurnos) {
    // Verificar que el turno exista
    const turno = await agendaRepository.getTurnoById(idTurno);
    if (!turno) {
      if (falla === '') falla = 'invalido';
      continue;
    }

    // Verificar duplicado
    const [hora] = await db.query("SELECT TIME_FORMAT(hora, '%H:%i') as hora FROM TURNO WHERE id_turno = ?", [idTurno]);
    const clave = `${turno.dia}|${hora[0].hora}`;
    
    // Verificar que no tenga ya una solicitud en ese turno
    const tieneSolicitud = await solicitudesRepository.tieneSolicitudEnTurno(idPracticante, idTurno);
    if (tieneSolicitud) {
      if (falla === '') falla = 'duplicado';
      continue;
    }

    // Verificar que no tenga otra solicitud a esa misma hora
    if (horasOcupadas.has(clave)) {
      if (falla === '') falla = 'ocupado';
      continue;
    }

    const idSolicitud = await solicitudesRepository.createSolicitud(idPracticante, idTurno);
    guardadas.push(idSolicitud);
    horasOcupadas.add(clave);
  }

  if (guardadas.length === 0) {
    throw new Error(falla === 'duplicado' ? 'Ya tenés una solicitud pendiente o aceptada para este turno' :
                    falla === 'ocupado' ? 'Esa hora ya la tenés' :
                    'El turno seleccionado no es válido');
  }

  return { guardadas: guardadas.length, parcial: guardadas.length < idsTurnos.length };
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

/**
 * Obtiene turnos disponibles para el practicante (con información de ocupación y estado de solicitud)
 */
async function getTurnosDisponiblesPracticante(idPracticante, idUsuario) {
  const db = require('../config/database');
  
  const [turnos] = await db.query(`
    SELECT
      t.id_turno,
      t.dia,
      TIME_FORMAT(t.hora, '%H:%i') AS hora,
      u.nombre AS entrenador,
      t.tipo,
      GREATEST(t.cupo - (
        SELECT COUNT(*)
        FROM SOLICITUD s
        WHERE s.id_turno = t.id_turno
          AND s.estado IN ('aceptada', 'baja_pedida')
      ), 0) AS lugares,
      EXISTS (
        SELECT 1
        FROM SOLICITUD s
        WHERE s.id_turno = t.id_turno
          AND s.id_practicante = ?
          AND s.estado IN ('pendiente', 'aceptada', 'baja_pedida')
      ) AS solicitado,
      EXISTS (
        SELECT 1
        FROM SOLICITUD s
        JOIN TURNO otro ON otro.id_turno = s.id_turno
        WHERE s.id_practicante = ?
          AND s.estado IN ('pendiente', 'aceptada', 'baja_pedida')
          AND otro.dia = t.dia
          AND otro.hora = t.hora
          AND otro.id_turno <> t.id_turno
      ) AS ocupado
    FROM TURNO t
    JOIN ENTRENADOR e ON e.id_entrenador = t.id_entrenador
    JOIN USUARIO u ON u.id_usuario = e.id_usuario
    ORDER BY FIELD(t.dia, 'lunes', 'martes', 'miercoles',
      'jueves', 'viernes', 'sabado', 'domingo'), t.hora, u.nombre
  `, [idPracticante, idPracticante]);
  
  return turnos;
}

function diaDeHoy() {
  return ['domingo', 'lunes', 'martes', 'miercoles', 'jueves', 'viernes', 'sabado'][new Date().getDay()];
}

async function recuperarHorario(idUsuario, idTurno, idNuevo, motivoTexto) {
  const motivo = String(motivoTexto || '').trim();
  if (!Number.isInteger(idTurno) || idTurno <= 0 || !Number.isInteger(idNuevo) || idNuevo <= 0 || motivo === '' || motivo.length > 255) {
    throw new Error('El turno seleccionado no es válido.');
  }
  const conexion = await db.getConnection();
  try {
    await conexion.beginTransaction();
    const [fijo] = await conexion.query(
      'SELECT s.id_practicante, t.id_entrenador, t.dia, t.hora FROM SOLICITUD s ' +
        'JOIN TURNO t ON t.id_turno = s.id_turno JOIN PRACTICANTE p ON p.id_practicante = s.id_practicante ' +
        'WHERE s.id_turno = ? AND s.estado IN (\'aceptada\', \'baja_pedida\') AND p.id_usuario = ? AND t.dia = ? FOR UPDATE',
      [idTurno, idUsuario, diaDeHoy()]
    );
    if (fijo.length === 0) throw new Error('El turno seleccionado no es válido.');
    const [ya] = await conexion.query(
      'SELECT id_recuperacion FROM RECUPERACION WHERE id_practicante = ? AND id_turno = ? AND fecha = CURDATE()',
      [fijo[0].id_practicante, idTurno]
    );
    if (ya.length > 0) throw new Error('Ese horario de hoy ya fue cambiado.');
    const [nuevo] = await conexion.query(
      'SELECT id_turno, cupo, hora FROM TURNO WHERE id_turno = ? AND id_entrenador = ? AND dia = ? AND hora > ? FOR UPDATE',
      [idNuevo, fijo[0].id_entrenador, fijo[0].dia, fijo[0].hora]
    );
    if (nuevo.length === 0) throw new Error('No hay un horario más tarde.');
    await conexion.query(
      'INSERT INTO RECUPERACION (id_practicante, id_turno, id_turno_recuperacion, fecha, motivo) VALUES (?, ?, ?, CURDATE(), ?)',
      [fijo[0].id_practicante, idTurno, idNuevo, motivo]
    );
    await conexion.commit();
    return { aviso: 'recuperado' };
  } catch (error) {
    await conexion.rollback();
    throw error;
  } finally {
    conexion.release();
  }
}

module.exports = {
  solicitarHorario,
  solicitarHorarios,
  listarSolicitudesEntrenador,
  listarSolicitudesPracticante,
  aceptarSolicitud,
  rechazarSolicitud,
  pedirBaja,
  aceptarBaja,
  rechazarBaja,
  darBaja,
  getTurnosDisponiblesPracticante,
  recuperarHorario,
};
