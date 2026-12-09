/**
 * Repositorio para los tableros (dashboard) de cada rol
 */
const db = require('../config/database');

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

async function getTurnosPosteriores(idTurno) {
  const [rows] = await db.query(
    'SELECT t.id_turno, TIME_FORMAT(t.hora, \'%H:%i\') AS hora, t.cupo, ' +
      '(SELECT COUNT(*) FROM SOLICITUD s WHERE s.id_turno = t.id_turno AND s.estado IN (\'aceptada\', \'baja_pedida\')) AS aceptadas, ' +
      '(SELECT COUNT(*) FROM RECUPERACION r WHERE r.id_turno = t.id_turno AND r.fecha = CURDATE()) AS se_van, ' +
      '(SELECT COUNT(*) FROM RECUPERACION r WHERE r.id_turno_recuperacion = t.id_turno AND r.fecha = CURDATE()) AS llegan ' +
      'FROM TURNO t JOIN TURNO fijo ON fijo.id_turno = ? ' +
      'WHERE t.id_entrenador = fijo.id_entrenador AND t.dia = fijo.dia AND t.hora > fijo.hora ORDER BY t.hora',
    [idTurno]
  );
  return rows;
}

async function getHorasOcupadasHoy(idUsuario, dia) {
  const [rows] = await db.query(
    'SELECT TIME_FORMAT(t.hora, \'%H:%i\') AS hora FROM SOLICITUD s JOIN TURNO t ON t.id_turno = s.id_turno ' +
      'JOIN PRACTICANTE p ON p.id_practicante = s.id_practicante ' +
      'WHERE p.id_usuario = ? AND s.estado IN (\'pendiente\', \'aceptada\', \'baja_pedida\') AND t.dia = ?',
    [idUsuario, dia]
  );
  return rows.map((fila) => fila.hora);
}

async function getRecuperacionesDeHoy(idUsuario) {
  const [rows] = await db.query(
    'SELECT r.id_turno, TIME_FORMAT(tr.hora, \'%H:%i\') AS hora, r.motivo FROM RECUPERACION r ' +
      'JOIN TURNO tr ON tr.id_turno = r.id_turno_recuperacion ' +
      'JOIN PRACTICANTE p ON p.id_practicante = r.id_practicante ' +
      'WHERE p.id_usuario = ? AND r.fecha = CURDATE()',
    [idUsuario]
  );
  return rows;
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
  getTurnosPosteriores,
  getHorasOcupadasHoy,
  getRecuperacionesDeHoy,
};
