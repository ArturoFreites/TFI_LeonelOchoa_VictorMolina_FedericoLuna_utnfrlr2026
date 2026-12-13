// Compatibilidad: la pantalla de caja se arma en caja/vista.js.
const { mesDeHoy, periodoMes } = require('../utils/dateHelpers');
const { datosDeCaja } = require('../models/cajaModel');
const { renderizarCaja } = require('./cajaRender');

async function paginaCaja(res, aviso, mesPedido) {
  const datos = await datosDeCaja(mesPedido, mesDeHoy, periodoMes);
  res.send(renderizarCaja({ ...datos, aviso }));
}

module.exports = { paginaCaja };
