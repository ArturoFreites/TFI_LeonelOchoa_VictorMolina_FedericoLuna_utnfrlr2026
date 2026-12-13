/**
 * Modelo de solicitudes de horarios — acceso a datos y lógica de negocio.
 */
const db = require('../config/database');
const agendaModel = require('./agendaModel');
const practicantesModel = require('./practicantesModel');
const entrenadoresModel = require('./entrenadoresModel');

async function createSolicitud(idPracticante, idTurno, estado = 'pendiente') {
  const [result] = await db.query(
    'INSERT INTO SOLICITUD (id_practicante, id_turno, estado) VALUES (?, ?, ?)',
    [idPracticante, idTurno, estado]
  );
  return result.insertId;
}

async function getSolicitudById(idSolicitud) {
  const [rows] = await db.query(
    `SELECT 
      s.id_solicitud,
      s.id_practicante,
      s.id_turno,
      s.estado,
      t.id_entrenador,
      t.dia,
      t.hora
    FROM SOLICITUD s
    JOIN TURNO t ON t.id_turno = s.id_turno
    WHERE s.id_solicitud = ?`,
    [idSolicitud]
  );
  return rows[0] || null;
}

async function getSolicitudesByEntrenador(idEntrenador, estado = null) {
  let query = `
    SELECT 
      s.id_solicitud,
      s.id_practicante,
      s.id_turno,
      s.estado,
      t.dia,
      t.hora,
      t.tipo,
      u.nombre as nombre_practicante
    FROM SOLICITUD s
    JOIN TURNO t ON t.id_turno = s.id_turno
    JOIN PRACTICANTE p ON p.id_practicante = s.id_practicante
    JOIN USUARIO u ON u.id_usuario = p.id_usuario
    WHERE t.id_entrenador = ?
  `;
  const params = [idEntrenador];
  if (estado) {
    query += ' AND s.estado = ?';
    params.push(estado);
  }
  query += ' ORDER BY t.dia, t.hora';
  const [rows] = await db.query(query, params);
  return rows;
}

async function getSolicitudesByPracticante(idPracticante, estado = null) {
  let query = `
    SELECT 
      s.id_solicitud,
      s.id_turno,
      s.estado,
      t.dia,
      t.hora,
      t.tipo
    FROM SOLICITUD s
    JOIN TURNO t ON t.id_turno = s.id_turno
    WHERE s.id_practicante = ?
  `;
  const params = [idPracticante];
  if (estado) {
    query += ' AND s.estado = ?';
    params.push(estado);
  }
  query += ' ORDER BY t.dia, t.hora';
  const [rows] = await db.query(query, params);
  return rows;
}

async function updateEstadoSolicitud(idSolicitud, estado) {
  const [result] = await db.query('UPDATE SOLICITUD SET estado = ? WHERE id_solicitud = ?', [
    estado,
    idSolicitud,
  ]);
  return result.affectedRows;
}

async function deleteSolicitud(idSolicitud) {
  const [result] = await db.query('DELETE FROM SOLICITUD WHERE id_solicitud = ?', [idSolicitud]);
  return result.affectedRows;
}

/**
 * Verifica si un practicante ya tiene una solicitud pendiente o aceptada en un turno
 */
async function tieneSolicitudEnTurno(idPracticante, idTurno) {
  const [rows] = await db.query(
    "SELECT COUNT(*) as total FROM SOLICITUD WHERE id_practicante = ? AND id_turno = ? AND estado IN ('pendiente', 'aceptada')",
    [idPracticante, idTurno]
  );
  return rows[0].total > 0;
}

/**
 * Crea una solicitud de horario (practicante)
 */
async function solicitarHorario(idPracticante, idTurno) {
  const puede = await practicantesModel.puedeReservar(idPracticante);
  if (!puede.puede) {
    throw new Error(puede.razon);
  }

  const turno = await agendaModel.getTurnoById(idTurno);
  if (!turno) {
    throw new Error('El turno seleccionado no es válido');
  }

  const tieneSolicitud = await tieneSolicitudEnTurno(idPracticante, idTurno);
  if (tieneSolicitud) {
    throw new Error('Ya tenés una solicitud pendiente o aceptada para este turno');
  }

  const idSolicitud = await createSolicitud(idPracticante, idTurno);
  return { idSolicitud };
}

/**
 * Crea múltiples solicitudes de horario (practicante)
 */
async function solicitarHorarios(idPracticante, idsTurnos) {
  if (!Array.isArray(idsTurnos) || idsTurnos.length === 0) {
    throw new Error('Elegí al menos un horario');
  }

  const puede = await practicantesModel.puedeReservar(idPracticante);
  if (!puede.puede) {
    throw new Error(puede.razon);
  }

  const guardadas = [];
  let falla = '';
  const horasOcupadas = new Set();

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
    const turno = await agendaModel.getTurnoById(idTurno);
    if (!turno) {
      if (falla === '') falla = 'invalido';
      continue;
    }

    const [hora] = await db.query("SELECT TIME_FORMAT(hora, '%H:%i') as hora FROM TURNO WHERE id_turno = ?", [idTurno]);
    const clave = `${turno.dia}|${hora[0].hora}`;
    
    const tieneSolicitud = await tieneSolicitudEnTurno(idPracticante, idTurno);
    if (tieneSolicitud) {
      if (falla === '') falla = 'duplicado';
      continue;
    }

    if (horasOcupadas.has(clave)) {
      if (falla === '') falla = 'ocupado';
      continue;
    }

    const idSolicitud = await createSolicitud(idPracticante, idTurno);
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
  const entrenador = await entrenadoresModel.getEntrenadorByUsuarioId(idUsuario);
  if (!entrenador) {
    throw new Error('Esta sesión no tiene entrenador');
  }
  return await getSolicitudesByEntrenador(entrenador.id_entrenador, estado);
}

/**
 * Lista solicitudes del practicante
 */
async function listarSolicitudesPracticante(idPracticante, estado = null) {
  return await getSolicitudesByPracticante(idPracticante, estado);
}

/**
 * Acepta una solicitud (entrenador)
 */
async function aceptarSolicitud(idSolicitud) {
  const solicitud = await getSolicitudById(idSolicitud);
  if (!solicitud) {
    throw new Error('Solicitud no encontrada');
  }

  if (solicitud.estado === 'aceptada') {
    throw new Error('Ese pedido ya estaba en ese estado');
  }

  const turno = await agendaModel.getTurnoById(solicitud.id_turno);
  const ocupados = await agendaModel.getOcupacionTurno(solicitud.id_turno);

  if (ocupados >= turno.cupo) {
    throw new Error('No hay lugar. El pedido no cambió');
  }

  const practicante = await practicantesModel.getPracticanteById(solicitud.id_practicante);
  if (!practicante) {
    throw new Error('Practicante no encontrado');
  }
  if (practicante.estado !== 'activo') {
    throw new Error('La ficha está inactiva');
  }
  if (!practicante.cuota_al_dia) {
    throw new Error('Falta la cuota de este mes');
  }

  await updateEstadoSolicitud(idSolicitud, 'aceptada');
  return { success: true };
}

/**
 * Rechaza una solicitud (entrenador)
 */
async function rechazarSolicitud(idSolicitud) {
  const solicitud = await getSolicitudById(idSolicitud);
  if (!solicitud) {
    throw new Error('Solicitud no encontrada');
  }

  if (solicitud.estado === 'rechazada') {
    throw new Error('Ese pedido ya estaba en ese estado');
  }

  await updateEstadoSolicitud(idSolicitud, 'rechazada');
  return { success: true };
}

/**
 * Pide baja de un turno (practicante)
 */
async function pedirBaja(idSolicitud) {
  const solicitud = await getSolicitudById(idSolicitud);
  if (!solicitud) {
    throw new Error('Solicitud no encontrada');
  }

  if (solicitud.estado !== 'aceptada') {
    throw new Error('Ese turno no está aceptado');
  }

  await updateEstadoSolicitud(idSolicitud, 'baja_pedida');
  return { success: true };
}

/**
 * Acepta la baja (entrenador)
 */
async function aceptarBaja(idSolicitud) {
  const solicitud = await getSolicitudById(idSolicitud);
  if (!solicitud) {
    throw new Error('Solicitud no encontrada');
  }

  if (solicitud.estado !== 'baja_pedida') {
    throw new Error('No hay baja pedida');
  }

  await deleteSolicitud(idSolicitud);
  return { success: true };
}

/**
 * Rechaza la baja (entrenador)
 */
async function rechazarBaja(idSolicitud) {
  const solicitud = await getSolicitudById(idSolicitud);
  if (!solicitud) {
    throw new Error('Solicitud no encontrada');
  }

  if (solicitud.estado !== 'baja_pedida') {
    throw new Error('No hay baja pedida');
  }

  await updateEstadoSolicitud(idSolicitud, 'aceptada');
  return { success: true };
}

/**
 * Da de baja directamente (entrenador)
 */
async function darBaja(idSolicitud) {
  await deleteSolicitud(idSolicitud);
  return { success: true };
}

/**
 * Obtiene turnos disponibles para el practicante (con información de ocupación y estado de solicitud)
 */
async function getTurnosDisponiblesPracticante(idPracticante, idUsuario) {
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

module.exports = {
  createSolicitud,
  getSolicitudById,
  getSolicitudesByEntrenador,
  getSolicitudesByPracticante,
  updateEstadoSolicitud,
  deleteSolicitud,
  tieneSolicitudEnTurno,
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
};
