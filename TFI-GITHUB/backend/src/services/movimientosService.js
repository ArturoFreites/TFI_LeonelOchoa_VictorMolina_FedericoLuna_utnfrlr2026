/**
 * Servicio de movimientos (caja)
 */
const movimientosRepository = require('../repositories/movimientosRepository');
const practicantesService = require('./practicantesService');
const { periodoMes, mesDeHoy } = require('../utils/dateHelpers');
const { montoValido, fechaValida, mesValido } = require('../utils/validators');

const METODOS_PAGO = ['efectivo', 'transferencia', 'debito', 'credito', 'mercado pago'];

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
    throw new Error('Elegí un practicante');
  }
  if (!fechaValida(fecha)) {
    throw new Error('La fecha no es válida');
  }
  if (!concepto || concepto.length > 160) {
    throw new Error('El concepto es obligatorio y llega hasta 160 caracteres');
  }
  if (!METODOS_PAGO.includes(metodoPago)) {
    throw new Error('Elegí un método de pago válido');
  }
  if (!montoValido(monto)) {
    throw new Error('El monto tiene que ser mayor que 0');
  }

  // Verificar que el practicante exista
  const practicante = await practicantesService.getPracticante(idPracticante);
  if (!practicante) {
    throw new Error('Ese practicante no está');
  }

  // Crear el movimiento
  const idMovimiento = await movimientosRepository.createMovimiento({
    idUsuario,
    idPracticante,
    fecha,
    concepto,
    monto,
    metodoPago,
    tipo: 'cobro',
  });

  // Actualizar cuota al día del practicante
  await practicantesService.actualizarCuotaAlDia(idPracticante);

  return { idMovimiento };
}

/**
 * Registra un pago
 */
async function registrarPago({ idUsuario, fecha, concepto, monto, metodoPago }) {
  if (!fechaValida(fecha)) {
    throw new Error('La fecha no es válida');
  }
  if (!concepto || concepto.length > 160) {
    throw new Error('El concepto es obligatorio y llega hasta 160 caracteres');
  }
  if (!montoValido(monto)) {
    throw new Error('El monto tiene que ser mayor que 0');
  }

  const idMovimiento = await movimientosRepository.createMovimiento({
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
    throw new Error('El mes no es válido');
  }

  const periodo = periodoMes(mes);
  if (!periodo) {
    throw new Error('El mes no es válido');
  }

  const cobrado = await movimientosRepository.getSumaCobrosEnPeriodo(
    periodo.inicio,
    periodo.fin
  );
  const pagado = await movimientosRepository.getSumaPagosEnPeriodo(periodo.inicio, periodo.fin);

  // Calcular esperado: suma de las últimas cuotas de practicantes activos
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
  const practicantesService = require('./practicantesService');
  const practicantes = await practicantesService.listarPracticantes();
  const activos = practicantes.filter((p) => p.estado === 'activo');

  let total = 0;
  for (const p of activos) {
    const ultimoCobro = await movimientosRepository.getUltimoCobro(p.id_practicante);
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
    throw new Error('El mes no es válido');
  }
  return await movimientosRepository.getCobrosEnPeriodo(periodo.inicio, periodo.fin);
}

/**
 * Lista pagos de un período
 */
async function getPagos(mes) {
  const periodo = periodoMes(mes || mesDeHoy());
  if (!periodo) {
    throw new Error('El mes no es válido');
  }
  return await movimientosRepository.getPagosEnPeriodo(periodo.inicio, periodo.fin);
}

module.exports = {
  registrarCobro,
  registrarPago,
  getResumenMes,
  getCobros,
  getPagos,
};
