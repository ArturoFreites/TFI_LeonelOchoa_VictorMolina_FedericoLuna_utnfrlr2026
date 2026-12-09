/**
 * Controlador de movimientos (caja)
 */
const movimientosService = require('../services/movimientosService');

/**
 * POST /api/movimientos/cobro
 */
async function registrarCobro(req, res, next) {
  try {
    const { id_practicante, fecha, concepto, monto, metodo_pago } = req.body;

    const result = await movimientosService.registrarCobro({
      idUsuario: req.session.id_usuario,
      idPracticante: Number(id_practicante),
      fecha,
      concepto,
      monto: Number(monto),
      metodoPago: metodo_pago,
    });

    res.status(201).json({ success: true, idMovimiento: result.idMovimiento });
  } catch (error) {
    if (error.message.includes('válid') || error.message.includes('Elegí') || error.message.includes('no está')) {
      return res.status(400).json({ error: error.message });
    }
    next(error);
  }
}

/**
 * POST /api/movimientos/pago
 */
async function registrarPago(req, res, next) {
  try {
    const { fecha, concepto, monto, metodo_pago } = req.body;

    const result = await movimientosService.registrarPago({
      idUsuario: req.session.id_usuario,
      fecha,
      concepto,
      monto: Number(monto),
      metodoPago: metodo_pago,
    });

    res.status(201).json({ success: true, idMovimiento: result.idMovimiento });
  } catch (error) {
    if (error.message.includes('válid')) {
      return res.status(400).json({ error: error.message });
    }
    next(error);
  }
}

/**
 * GET /api/movimientos/resumen?mes=YYYY-MM
 */
async function getResumen(req, res, next) {
  try {
    const { mes } = req.query;
    const resumen = await movimientosService.getResumenMes(mes);
    res.json(resumen);
  } catch (error) {
    if (error.message.includes('válid')) {
      return res.status(400).json({ error: error.message });
    }
    next(error);
  }
}

/**
 * GET /api/movimientos/cobros?mes=YYYY-MM
 */
async function getCobros(req, res, next) {
  try {
    const { mes } = req.query;
    const cobros = await movimientosService.getCobros(mes);
    res.json({ cobros });
  } catch (error) {
    next(error);
  }
}

/**
 * GET /api/movimientos/pagos?mes=YYYY-MM
 */
async function getPagos(req, res, next) {
  try {
    const { mes } = req.query;
    const pagos = await movimientosService.getPagos(mes);
    res.json({ pagos });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  registrarCobro,
  registrarPago,
  getResumen,
  getCobros,
  getPagos,
};
