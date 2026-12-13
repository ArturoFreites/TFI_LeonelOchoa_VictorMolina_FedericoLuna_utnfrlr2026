/**
 * Modelo de tableros (dashboard) — acceso a datos y lógica de negocio por rol.
 */
const db = require('../config/database');
const mantenimientoModel = require('./mantenimientoModel');
const entrenadoresModel = require('./entrenadoresModel');

/**
 * Obtiene practicantes que deben la cuota del mes actual
 */
async function getPracticantesMorosos() {
  const query = `
    SELECT u.nombre, p.estado 
    FROM PRACTICANTE p 
    JOIN USUARIO u ON u.id_usuario = p.id_usuario 
    WHERE NOT EXISTS (
      SELECT 1 FROM MOVIMIENTO m 
      WHERE m.id_practicante = p.id_practicante 
        AND m.tipo = 'cobro' 
        AND m.monto > 0 
        AND m.fecha >= DATE_FORMAT(CURDATE(), '%Y-%m-01') 
        AND m.fecha < DATE_ADD(DATE_FORMAT(CURDATE(), '%Y-%m-01'), INTERVAL 1 MONTH)
    ) 
    ORDER BY u.nombre
  `;
  const [rows] = await db.query(query);
  return rows;
}

/**
 * Obtiene el total cobrado en el mes actual
 */
async function getTotalCobradoMes() {
  const query = `
    SELECT COALESCE(SUM(monto), 0) AS cobros 
    FROM MOVIMIENTO 
    WHERE tipo = 'cobro' 
      AND fecha >= DATE_FORMAT(CURDATE(), '%Y-%m-01') 
      AND fecha < DATE_ADD(DATE_FORMAT(CURDATE(), '%Y-%m-01'), INTERVAL 1 MONTH)
  `;
  const [rows] = await db.query(query);
  return rows[0].cobros;
}

/**
 * Obtiene el monto esperado de practicantes activos
 */
async function getMontoEsperadoActivos() {
  const query = `
    SELECT COALESCE(SUM((
      SELECT m.monto FROM MOVIMIENTO m WHERE m.id_practicante = p.id_practicante
      AND m.tipo = 'cobro' AND m.monto > 0 ORDER BY m.fecha DESC, m.id_movimiento DESC LIMIT 1
    )), 0) AS esperado FROM PRACTICANTE p WHERE p.estado = 'activo'
  `;
  const [rows] = await db.query(query);
  return Number(rows[0].esperado);
}

/**
 * Obtiene el número de solicitudes pendientes
 */
async function getSolicitudesPendientes() {
  const query = `SELECT COUNT(*) AS n FROM SOLICITUD WHERE estado = 'pendiente'`;
  const [rows] = await db.query(query);
  return rows[0].n;
}

/**
 * Obtiene los turnos de hoy con aceptados
 */
async function getTurnosHoy(dia) {
  const query = `
    SELECT 
      t.id_turno, 
      u.nombre AS entrenador, 
      TIME_FORMAT(t.hora, '%H:%i') AS hora, 
      t.tipo, 
      t.cupo, 
      (SELECT COUNT(*) FROM SOLICITUD s WHERE s.id_turno = t.id_turno AND s.estado IN ('aceptada', 'baja_pedida')) AS aceptadas 
    FROM TURNO t 
    JOIN ENTRENADOR e ON e.id_entrenador = t.id_entrenador 
    JOIN USUARIO u ON u.id_usuario = e.id_usuario 
    WHERE t.dia = ? 
    ORDER BY t.hora, u.nombre
  `;
  const [rows] = await db.query(query, [dia]);
  return rows;
}

/**
 * Obtiene los practicantes aceptados en turnos de hoy
 */
async function getAceptadosHoy(dia) {
  const query = `
    SELECT 
      s.id_turno, 
      s.id_practicante, 
      u.nombre 
    FROM SOLICITUD s 
    JOIN TURNO t ON t.id_turno = s.id_turno 
    JOIN PRACTICANTE p ON p.id_practicante = s.id_practicante 
    JOIN USUARIO u ON u.id_usuario = p.id_usuario 
    WHERE t.dia = ? AND s.estado IN ('aceptada', 'baja_pedida') 
    ORDER BY u.nombre
  `;
  const [rows] = await db.query(query, [dia]);
  return rows;
}

/**
 * Obtiene las recuperaciones de hoy
 */
async function getRecuperacionesHoy() {
  const query = `
    SELECT 
      r.id_practicante, 
      r.id_turno, 
      r.id_turno_recuperacion, 
      u.nombre, 
      TIME_FORMAT(tf.hora, '%H:%i') AS desde, 
      TIME_FORMAT(tr.hora, '%H:%i') AS hasta, 
      r.motivo 
    FROM RECUPERACION r 
    JOIN PRACTICANTE p ON p.id_practicante = r.id_practicante 
    JOIN USUARIO u ON u.id_usuario = p.id_usuario 
    JOIN TURNO tf ON tf.id_turno = r.id_turno 
    JOIN TURNO tr ON tr.id_turno = r.id_turno_recuperacion 
    WHERE r.fecha = CURDATE() 
    ORDER BY tr.hora, u.nombre
  `;
  const [rows] = await db.query(query);
  return rows;
}

/**
 * ENTRENADOR: Obtiene turnos de hoy del entrenador
 */
async function getTurnosHoyEntrenador(idEntrenador, dia) {
  const query = `
    SELECT 
      t.id_turno, 
      TIME_FORMAT(t.hora, '%H:%i') AS hora, 
      t.tipo, 
      t.cupo, 
      (SELECT COUNT(*) FROM SOLICITUD s WHERE s.id_turno = t.id_turno AND s.estado IN ('aceptada', 'baja_pedida')) AS aceptadas 
    FROM TURNO t 
    WHERE t.id_entrenador = ? AND t.dia = ? 
    ORDER BY t.hora
  `;
  const [rows] = await db.query(query, [idEntrenador, dia]);
  return rows;
}

/**
 * ENTRENADOR: Obtiene aceptados en turnos de hoy del entrenador
 */
async function getAceptadosHoyEntrenador(idEntrenador, dia) {
  const query = `
    SELECT 
      s.id_turno, 
      s.id_practicante, 
      u.nombre 
    FROM SOLICITUD s 
    JOIN TURNO t ON t.id_turno = s.id_turno 
    JOIN PRACTICANTE p ON p.id_practicante = s.id_practicante 
    JOIN USUARIO u ON u.id_usuario = p.id_usuario 
    WHERE t.id_entrenador = ? AND t.dia = ? AND s.estado IN ('aceptada', 'baja_pedida') 
    ORDER BY t.hora, u.nombre
  `;
  const [rows] = await db.query(query, [idEntrenador, dia]);
  return rows;
}

/**
 * ENTRENADOR: Obtiene recuperaciones de hoy del entrenador
 */
async function getRecuperacionesHoyEntrenador(idEntrenador) {
  const query = `
    SELECT 
      r.id_practicante, 
      r.id_turno, 
      r.id_turno_recuperacion, 
      u.nombre, 
      TIME_FORMAT(tf.hora, '%H:%i') AS desde, 
      TIME_FORMAT(tr.hora, '%H:%i') AS hasta, 
      r.motivo 
    FROM RECUPERACION r 
    JOIN PRACTICANTE p ON p.id_practicante = r.id_practicante 
    JOIN USUARIO u ON u.id_usuario = p.id_usuario 
    JOIN TURNO tf ON tf.id_turno = r.id_turno 
    JOIN TURNO tr ON tr.id_turno = r.id_turno_recuperacion 
    WHERE r.fecha = CURDATE() AND tf.id_entrenador = ? 
    ORDER BY tr.hora, u.nombre
  `;
  const [rows] = await db.query(query, [idEntrenador]);
  return rows;
}

/**
 * ENTRENADOR: Obtiene solicitudes pendientes del entrenador
 */
async function getSolicitudesPendientesEntrenador(idEntrenador) {
  const query = `
    SELECT 
      u.nombre, 
      t.dia, 
      TIME_FORMAT(t.hora, '%H:%i') AS hora 
    FROM SOLICITUD s 
    JOIN TURNO t ON t.id_turno = s.id_turno 
    JOIN PRACTICANTE p ON p.id_practicante = s.id_practicante 
    JOIN USUARIO u ON u.id_usuario = p.id_usuario 
    WHERE t.id_entrenador = ? AND s.estado = 'pendiente' 
    ORDER BY FIELD(t.dia, 'lunes', 'martes', 'miercoles', 'jueves', 'viernes', 'sabado', 'domingo'), t.hora, u.nombre
  `;
  const [rows] = await db.query(query, [idEntrenador]);
  return rows;
}

/**
 * ENTRENADOR: Obtiene practicantes a cargo del entrenador
 */
async function getPracticantesACargo(idEntrenador) {
  const query = `SELECT COUNT(*) AS n FROM PRACTICANTE WHERE id_entrenador = ?`;
  const [rows] = await db.query(query, [idEntrenador]);
  return rows[0].n;
}

/**
 * PRACTICANTE: Obtiene solicitudes del practicante
 */
async function getSolicitudesPracticante(idPracticante) {
  const query = `
    SELECT 
      s.id_solicitud,
      t.dia,
      TIME_FORMAT(t.hora, '%H:%i') AS hora,
      u.nombre AS entrenador,
      s.estado
    FROM SOLICITUD s
    JOIN TURNO t ON t.id_turno = s.id_turno
    JOIN ENTRENADOR e ON e.id_entrenador = t.id_entrenador
    JOIN USUARIO u ON u.id_usuario = e.id_usuario
    WHERE s.id_practicante = ?
    ORDER BY s.id_solicitud DESC
    LIMIT 10
  `;
  const [rows] = await db.query(query, [idPracticante]);
  return rows;
}

/**
 * PRACTICANTE: Obtiene consultas del practicante
 */
async function getConsultasPracticante(idPracticante) {
  const query = `
    SELECT 
      c.id_consulta,
      c.pregunta,
      c.respuesta,
      c.fecha
    FROM CONSULTA c
    WHERE c.id_practicante = ?
    ORDER BY c.id_consulta DESC
    LIMIT 10
  `;
  const [rows] = await db.query(query, [idPracticante]);
  return rows;
}

/**
 * PRACTICANTE: Verifica cuota al día
 */
async function getCuotaAlDia(idPracticante) {
  const query = `SELECT cuota_al_dia FROM PRACTICANTE WHERE id_practicante = ?`;
  const [rows] = await db.query(query, [idPracticante]);
  return rows[0]?.cuota_al_dia || 0;
}

async function getDebenEntrenador(idEntrenador) {
  const [rows] = await db.query(
    'SELECT u.nombre FROM PRACTICANTE p JOIN USUARIO u ON u.id_usuario = p.id_usuario ' +
      'WHERE p.id_entrenador = ? AND NOT EXISTS (SELECT 1 FROM MOVIMIENTO m WHERE m.id_practicante = p.id_practicante ' +
      'AND m.tipo = \'cobro\' AND m.monto > 0 AND m.fecha >= DATE_FORMAT(CURDATE(), \'%Y-%m-01\') ' +
      'AND m.fecha < DATE_ADD(DATE_FORMAT(CURDATE(), \'%Y-%m-01\'), INTERVAL 1 MONTH)) ORDER BY u.nombre',
    [idEntrenador]
  );
  return rows;
}

async function getSugeridosEntrenador(idEntrenador) {
  const [rows] = await db.query(
    'SELECT u.id_usuario, u.nombre FROM PRACTICANTE p JOIN USUARIO u ON u.id_usuario = p.id_usuario ' +
      'WHERE p.id_entrenador = ? ORDER BY u.nombre',
    [idEntrenador]
  );
  return rows;
}

async function getInicioPracticante(idUsuario) {
  const [persona] = await db.query(
    'SELECT p.id_practicante, up.nombre AS practicante, ue.id_usuario AS id_entrenador_usuario, ue.nombre AS entrenador, EXISTS (SELECT 1 FROM MOVIMIENTO m WHERE m.id_practicante = p.id_practicante ' +
      'AND m.tipo = \'cobro\' AND m.monto > 0 AND m.fecha >= DATE_FORMAT(CURDATE(), \'%Y-%m-01\') ' +
      'AND m.fecha < DATE_ADD(DATE_FORMAT(CURDATE(), \'%Y-%m-01\'), INTERVAL 1 MONTH)) AS cuota_al_dia, ' +
      'COALESCE((SELECT m.monto FROM MOVIMIENTO m WHERE m.id_practicante = p.id_practicante AND m.tipo = \'cobro\' ' +
      'ORDER BY m.fecha DESC, m.id_movimiento DESC LIMIT 1), 0) AS adeudado ' +
      'FROM PRACTICANTE p JOIN USUARIO up ON up.id_usuario = p.id_usuario ' +
      'JOIN ENTRENADOR e ON e.id_entrenador = p.id_entrenador ' +
      'JOIN USUARIO ue ON ue.id_usuario = e.id_usuario WHERE p.id_usuario = ?',
    [idUsuario]
  );
  return persona[0] || null;
}

async function getTurnosAceptadosPracticante(idUsuario) {
  const [rows] = await db.query(
    'SELECT t.id_turno, t.dia, TIME_FORMAT(t.hora, \'%H:%i\') AS hora, t.tipo, u.nombre AS entrenador FROM SOLICITUD s ' +
      'JOIN TURNO t ON t.id_turno = s.id_turno JOIN ENTRENADOR e ON e.id_entrenador = t.id_entrenador ' +
      'JOIN USUARIO u ON u.id_usuario = e.id_usuario JOIN PRACTICANTE p ON p.id_practicante = s.id_practicante ' +
      'WHERE p.id_usuario = ? AND s.estado IN (\'aceptada\', \'baja_pedida\') ' +
      'ORDER BY FIELD(t.dia, \'lunes\', \'martes\', \'miercoles\', \'jueves\', \'viernes\', \'sabado\', \'domingo\'), t.hora',
    [idUsuario]
  );
  return rows;
}

/**
 * Obtiene el día actual en formato del original (lunes, martes, etc.)
 */
function getDiaHoy() {
  const dias = ['domingo', 'lunes', 'martes', 'miercoles', 'jueves', 'viernes', 'sabado'];
  const hoy = new Date();
  return dias[hoy.getDay()];
}

/**
 * Agrupa practicantes aceptados por turno
 */
function agruparPorTurno(aceptados) {
  const grupos = {};
  for (const item of aceptados) {
    if (!grupos[item.id_turno]) {
      grupos[item.id_turno] = [];
    }
    grupos[item.id_turno].push(item.nombre);
  }
  return grupos;
}

/**
 * Obtiene el tablero completo del administrador
 */
async function getTableroAdmin() {
  await mantenimientoModel.prepararInicio();
  const dia = getDiaHoy();
  
  const [
    morosos,
    cobrado,
    esperado,
    pendientes,
    turnosHoy,
    aceptadosHoy,
    recuperaciones
  ] = await Promise.all([
    getPracticantesMorosos(),
    getTotalCobradoMes(),
    getMontoEsperadoActivos(),
    getSolicitudesPendientes(),
    getTurnosHoy(dia),
    getAceptadosHoy(dia),
    getRecuperacionesHoy()
  ]);
  
  const aceptadosPorTurno = agruparPorTurno(aceptadosHoy);
  
  const turnosConDetalle = turnosHoy.map(turno => {
    const nombres = aceptadosPorTurno[turno.id_turno] || [];
    const lugares = turno.cupo - nombres.length;
    
    return {
      ...turno,
      aceptados: nombres,
      lugares: lugares < 0 ? 0 : lugares
    };
  });
  
  return {
    cifras: {
      esperado,
      cobrado,
      deben: morosos.length,
      pendientes
    },
    morosos,
    dia,
    turnosHoy: turnosConDetalle,
    recuperaciones
  };
}

/**
 * Obtiene el tablero del entrenador
 */
async function getTableroEntrenador(idUsuario) {
  await mantenimientoModel.prepararInicio();
  const entrenador = await entrenadoresModel.getEntrenadorByUsuarioId(idUsuario);
  const idEntrenador = entrenador?.id_entrenador;
  
  if (!idEntrenador) {
    return {
      error: 'Esta sesión no tiene entrenador.'
    };
  }
  
  const dia = getDiaHoy();
  
  const [
    turnosHoy,
    aceptadosHoy,
    recuperaciones,
    pendientes,
    aCargo,
    deben,
    sugeridos
  ] = await Promise.all([
    getTurnosHoyEntrenador(idEntrenador, dia),
    getAceptadosHoyEntrenador(idEntrenador, dia),
    getRecuperacionesHoyEntrenador(idEntrenador),
    getSolicitudesPendientesEntrenador(idEntrenador),
    getPracticantesACargo(idEntrenador),
    getDebenEntrenador(idEntrenador),
    getSugeridosEntrenador(idEntrenador)
  ]);
  
  const aceptadosPorTurno = agruparPorTurno(aceptadosHoy);
  
  const turnosConDetalle = turnosHoy.map(turno => {
    const nombres = aceptadosPorTurno[turno.id_turno] || [];
    const lugares = turno.cupo - nombres.length;
    
    return {
      ...turno,
      aceptados: nombres,
      lugares: lugares < 0 ? 0 : lugares
    };
  });
  
  return {
    dia,
    turnosHoy: turnosConDetalle,
    recuperaciones,
    pendientes,
    aCargo,
    deben,
    sugeridos
  };
}

/**
 * Obtiene el tablero del practicante
 */
async function getTableroPracticante(idUsuario) {
  await mantenimientoModel.prepararInicio();
  const persona = await getInicioPracticante(idUsuario);
  if (!persona) {
    return { error: 'Esta sesión no tiene practicante.' };
  }
  const dia = getDiaHoy();
  const turnos = await getTurnosAceptadosPracticante(idUsuario);
  const hoy = turnos.filter((fila) => fila.dia === dia);
  return {
    dia,
    persona: {
      id_practicante: persona.id_practicante,
      entrenador: persona.entrenador,
      id_entrenador_usuario: persona.id_entrenador_usuario,
      cuota_al_dia: Boolean(persona.cuota_al_dia),
      adeudado: Number(persona.adeudado)
    },
    turnos,
    hoy,
    rutinas: [],
    ejercicios: 0
  };
}

module.exports = {
  getPracticantesMorosos,
  getTotalCobradoMes,
  getMontoEsperadoActivos,
  getSolicitudesPendientes,
  getTurnosHoy,
  getAceptadosHoy,
  getRecuperacionesHoy,
  getTurnosHoyEntrenador,
  getAceptadosHoyEntrenador,
  getRecuperacionesHoyEntrenador,
  getSolicitudesPendientesEntrenador,
  getPracticantesACargo,
  getSolicitudesPracticante,
  getConsultasPracticante,
  getCuotaAlDia,
  getDebenEntrenador,
  getSugeridosEntrenador,
  getInicioPracticante,
  getTurnosAceptadosPracticante,
  getTableroAdmin,
  getTableroEntrenador,
  getTableroPracticante,
};
