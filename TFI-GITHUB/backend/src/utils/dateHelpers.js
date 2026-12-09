/**
 * Helpers de fechas
 */

/**
 * Devuelve el mes actual en formato YYYY-MM
 */
function mesDeHoy() {
  const hoy = new Date();
  return hoy.getFullYear() + '-' + String(hoy.getMonth() + 1).padStart(2, '0');
}

/**
 * Devuelve el primer día del mes y el primer día del mes siguiente
 * @param {string} valor - Mes en formato YYYY-MM
 * @returns {{valor: string, inicio: string, fin: string} | null}
 */
function periodoMes(valor) {
  const partes = /^(\d{4})-(\d{2})$/.exec(valor);
  if (!partes) return null;
  const anio = Number(partes[1]);
  const mes = Number(partes[2]);
  if (mes < 1 || mes > 12) return null;
  const siguienteMes = mes === 12 ? 1 : mes + 1;
  const siguienteAnio = mes === 12 ? anio + 1 : anio;
  return {
    valor: valor,
    inicio: valor + '-01',
    fin: String(siguienteAnio) + '-' + String(siguienteMes).padStart(2, '0') + '-01',
  };
}

/**
 * Días de la semana en español
 */
function diasDeLaSemana() {
  return [
    ['lunes', 'Lunes'],
    ['martes', 'Martes'],
    ['miercoles', 'Miércoles'],
    ['jueves', 'Jueves'],
    ['viernes', 'Viernes'],
    ['sabado', 'Sábado'],
    ['domingo', 'Domingo'],
  ];
}

module.exports = {
  mesDeHoy,
  periodoMes,
  diasDeLaSemana,
};
