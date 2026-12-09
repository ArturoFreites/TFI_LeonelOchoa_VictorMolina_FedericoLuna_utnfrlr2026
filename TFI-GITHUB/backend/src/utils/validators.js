/**
 * Validaciones comunes
 */

/**
 * Valida que un monto sea válido (número finito, > 0, dentro del límite DECIMAL(10,2))
 */
function montoValido(valor) {
  return Number.isFinite(valor) && valor > 0 && valor <= 99999999.99;
}

/**
 * Valida que una fecha sea válida en formato YYYY-MM-DD
 */
function fechaValida(valor) {
  const partes = /^(\d{4})-(\d{2})-(\d{2})$/.exec(valor);
  if (!partes) return false;
  const anio = Number(partes[1]);
  const mes = Number(partes[2]);
  const dia = Number(partes[3]);
  const fecha = new Date(Date.UTC(anio, mes - 1, dia));
  return (
    fecha.getUTCFullYear() === anio &&
    fecha.getUTCMonth() === mes - 1 &&
    fecha.getUTCDate() === dia
  );
}

/**
 * Valida formato de mes YYYY-MM
 */
function mesValido(valor) {
  const partes = /^(\d{4})-(\d{2})$/.exec(valor);
  if (!partes) return false;
  const mes = Number(partes[2]);
  return mes >= 1 && mes <= 12;
}

/**
 * Valida día de la semana
 */
function diaValido(valor) {
  const dias = ['lunes', 'martes', 'miercoles', 'jueves', 'viernes', 'sabado', 'domingo'];
  return dias.includes(String(valor).toLowerCase());
}

/**
 * Valida hora en formato HH:MM:SS o HH:MM
 */
function horaValida(valor) {
  return /^([01]\d|2[0-3]):([0-5]\d)(:[0-5]\d)?$/.test(String(valor));
}

/**
 * Valida que un entero sea positivo
 */
function enteroPositivo(valor) {
  return Number.isInteger(valor) && valor > 0;
}

module.exports = {
  montoValido,
  fechaValida,
  mesValido,
  diaValido,
  horaValida,
  enteroPositivo,
};
