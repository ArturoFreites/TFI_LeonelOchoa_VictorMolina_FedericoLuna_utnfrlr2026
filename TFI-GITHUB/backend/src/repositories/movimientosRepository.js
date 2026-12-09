/**
 * Repositorio de movimientos (caja: cobros y pagos)
 */
const db = require('../config/database');

/**
 * Crea un movimiento (cobro o pago)
 */
async function createMovimiento({
  idUsuario,
  idPracticante,
  fecha,
  concepto,
  monto,
  metodoPago,
  tipo,
}) {
  const [result] = await db.query(
    'INSERT INTO MOVIMIENTO (id_usuario, id_practicante, fecha, concepto, monto, metodo_pago, tipo) VALUES (?, ?, ?, ?, ?, ?, ?)',
    [idUsuario, idPracticante, fecha, concepto, monto, metodoPago, tipo]
  );
  return result.insertId;
}

/**
 * Obtiene los cobros de un período
 */
async function getCobrosEnPeriodo(fechaInicio, fechaFin) {
  const [rows] = await db.query(
    `SELECT 
      m.id_movimiento,
      m.fecha,
      m.concepto,
      m.monto,
      m.metodo_pago,
      p.id_practicante,
      u.nombre as nombre_practicante
    FROM MOVIMIENTO m
    LEFT JOIN PRACTICANTE p ON p.id_practicante = m.id_practicante
    LEFT JOIN USUARIO u ON u.id_usuario = p.id_usuario
    WHERE m.tipo = 'cobro' AND m.fecha >= ? AND m.fecha < ?
    ORDER BY m.fecha DESC`,
    [fechaInicio, fechaFin]
  );
  return rows;
}

/**
 * Obtiene los pagos de un período
 */
async function getPagosEnPeriodo(fechaInicio, fechaFin) {
  const [rows] = await db.query(
    `SELECT 
      m.id_movimiento,
      m.fecha,
      m.concepto,
      m.monto,
      m.metodo_pago
    FROM MOVIMIENTO m
    WHERE m.tipo = 'pago' AND m.fecha >= ? AND m.fecha < ?
    ORDER BY m.fecha DESC`,
    [fechaInicio, fechaFin]
  );
  return rows;
}

/**
 * Suma total de cobros en un período
 */
async function getSumaCobrosEnPeriodo(fechaInicio, fechaFin) {
  const [rows] = await db.query(
    'SELECT COALESCE(SUM(monto), 0) AS total FROM MOVIMIENTO WHERE tipo = ? AND fecha >= ? AND fecha < ?',
    ['cobro', fechaInicio, fechaFin]
  );
  return Number(rows[0].total);
}

/**
 * Suma total de pagos en un período
 */
async function getSumaPagosEnPeriodo(fechaInicio, fechaFin) {
  const [rows] = await db.query(
    'SELECT COALESCE(SUM(monto), 0) AS total FROM MOVIMIENTO WHERE tipo = ? AND fecha >= ? AND fecha < ?',
    ['pago', fechaInicio, fechaFin]
  );
  return Number(rows[0].total);
}

/**
 * Verifica si un practicante tiene cobro en un mes
 */
async function tieneCobro(idPracticante, fechaInicio, fechaFin) {
  const [rows] = await db.query(
    'SELECT COUNT(*) as total FROM MOVIMIENTO WHERE id_practicante = ? AND tipo = ? AND monto > 0 AND fecha >= ? AND fecha < ?',
    [idPracticante, 'cobro', fechaInicio, fechaFin]
  );
  return rows[0].total > 0;
}

/**
 * Obtiene el último cobro de un practicante
 */
async function getUltimoCobro(idPracticante) {
  const [rows] = await db.query(
    'SELECT monto FROM MOVIMIENTO WHERE id_practicante = ? AND tipo = ? AND monto > 0 ORDER BY fecha DESC, id_movimiento DESC LIMIT 1',
    [idPracticante, 'cobro']
  );
  return rows[0] || null;
}

module.exports = {
  createMovimiento,
  getCobrosEnPeriodo,
  getPagosEnPeriodo,
  getSumaCobrosEnPeriodo,
  getSumaPagosEnPeriodo,
  tieneCobro,
  getUltimoCobro,
};
