// La aceptación manual del pedido queda en el código. En false, el cupo se toma al pedir.
const ACEPTACION_MANUAL =
  process.env.ATLAS_ACEPTACION_MANUAL === '1' || process.env.ATLAS_ACEPTACION_MANUAL === 'true';

module.exports = { ACEPTACION_MANUAL };
