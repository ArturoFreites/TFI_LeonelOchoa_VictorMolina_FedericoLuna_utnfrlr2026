/**
 * Modelo de movimientos (caja: cobros y pagos) — acceso a datos y lógica de negocio.
 */
const db = require('../config/database');
const { periodoMes, mesDeHoy } = require('../utils/dateHelpers');
const { montoValido, fechaValida, mesValido } = require('../utils/validators');

const METODOS_PAGO = ['efectivo', 'transferencia', 'debito', 'credito', 'mercado pago'];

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

/**
 * Registra un cobro
 */
async function registrarCobro({
  idUsuario,
  idPracticante,
  fecha,
  concepto,
  monto,
  metodoPago,
}) {
  // Validaciones
  if (!idPracticante || idPracticante <= 0) {
    throw new Error('Elegí un practicante.');
  }
  if (!fechaValida(fecha)) {
    throw new Error('La fecha no es válida.');
  }
  if (!concepto || concepto.length > 160) {
    throw new Error('El concepto es obligatorio y llega hasta 160 caracteres.');
  }
  if (!METODOS_PAGO.includes(metodoPago)) {
    throw new Error('Elegí un método.');
  }
  if (!montoValido(monto)) {
    throw new Error('El monto tiene que ser mayor que 0.');
  }

  const practicantesModel = require('./practicantesModel');
  const practicante = await practicantesModel.getPracticante(idPracticante);
  if (!practicante) {
    throw new Error('Ese practicante no está.');
  }

  const idMovimiento = await createMovimiento({
    idUsuario,
    idPracticante,
    fecha,
    concepto,
    monto,
    metodoPago,
    tipo: 'cobro',
  });

  await practicantesModel.actualizarCuotaAlDia(idPracticante);

  return { idMovimiento };
}

/**
 * Registra un pago
 */
async function registrarPago({ idUsuario, fecha, concepto, monto, metodoPago }) {
  if (!fechaValida(fecha)) {
    throw new Error('La fecha no es válida.');
  }
  if (!concepto || concepto.length > 160) {
    throw new Error('El concepto es obligatorio y llega hasta 160 caracteres.');
  }
  if (!montoValido(monto)) {
    throw new Error('El monto tiene que ser mayor que 0.');
  }

  const idMovimiento = await createMovimiento({
    idUsuario,
    idPracticante: null,
    fecha,
    concepto,
    monto,
    metodoPago: metodoPago || null,
    tipo: 'pago',
  });

  return { idMovimiento };
}

/**
 * Obtiene el resumen de un mes: cobrado, esperado, pagos
 */
async function getResumenMes(mes) {
  if (!mesValido(mes)) {
    throw new Error('El mes no es válido.');
  }

  const periodo = periodoMes(mes);
  if (!periodo) {
    throw new Error('El mes no es válido.');
  }

  const cobrado = await getSumaCobrosEnPeriodo(periodo.inicio, periodo.fin);
  const pagado = await getSumaPagosEnPeriodo(periodo.inicio, periodo.fin);

  const esperado = await calcularMontoEsperado();

  return {
    mes: periodo.valor,
    cobrado,
    esperado,
    pagado,
  };
}

/**
 * Calcula el monto esperado del mes actual basado en los últimos cobros de cada practicante activo
 */
async function calcularMontoEsperado() {
  const practicantesModel = require('./practicantesModel');
  const practicantes = await practicantesModel.listarPracticantes();
  const activos = practicantes.filter((p) => p.estado === 'activo');

  let total = 0;
  for (const p of activos) {
    const ultimoCobro = await getUltimoCobro(p.id_practicante);
    if (ultimoCobro) {
      total += Number(ultimoCobro.monto);
    }
  }
  return total;
}

/**
 * Lista cobros de un período
 */
async function getCobros(mes) {
  const periodo = periodoMes(mes || mesDeHoy());
  if (!periodo) {
    throw new Error('El mes no es válido.');
  }
  return await getCobrosEnPeriodo(periodo.inicio, periodo.fin);
}

/**
 * Lista pagos de un período
 */
async function getPagos(mes) {
  const periodo = periodoMes(mes || mesDeHoy());
  if (!periodo) {
    throw new Error('El mes no es válido.');
  }
  return await getPagosEnPeriodo(periodo.inicio, periodo.fin);
}

module.exports = {
  createMovimiento,
  getCobrosEnPeriodo,
  getPagosEnPeriodo,
  getSumaCobrosEnPeriodo,
  getSumaPagosEnPeriodo,
  tieneCobro,
  getUltimoCobro,
  registrarCobro,
  registrarPago,
  getResumenMes,
  getCobros,
  getPagos,
};
