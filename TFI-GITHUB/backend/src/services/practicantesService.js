/**
 * Servicio de practicantes
 */
const practicantesRepository = require('../repositories/practicantesRepository');
const mantenimientoService = require('./mantenimientoService');
const movimientosRepository = require('../repositories/movimientosRepository');
const { periodoMes, mesDeHoy } = require('../utils/dateHelpers');

/**
 * Actualiza el estado de cuota al día de un practicante
 * Lógica consolidada: tiene cuota al día si tiene al menos un cobro > 0 en el mes actual
 */
async function actualizarCuotaAlDia(idPracticante) {
  const periodo = periodoMes(mesDeHoy());
  if (!periodo) return;

  const tieneCobro = await movimientosRepository.tieneCobro(
    idPracticante,
    periodo.inicio,
    periodo.fin
  );
  await practicantesRepository.updateCuotaAlDia(idPracticante, tieneCobro);
}

/**
 * Verifica si un practicante cumple requisitos para solicitar horarios
 */
async function puedeReservar(idPracticante) {
  const practicante = await practicantesRepository.getPracticanteById(idPracticante);
  if (!practicante) {
    return { puede: false, razon: 'Practicante no encontrado' };
  }
  if (practicante.estado !== 'activo') {
    return { puede: false, razon: 'La ficha está inactiva' };
  }
  if (!practicante.cuota_al_dia) {
    return { puede: false, razon: 'Falta la cuota de este mes' };
  }
  return { puede: true };
}

/**
 * Lista todos los practicantes
 */
async function listarPracticantes() {
  return await practicantesRepository.listarPracticantes();
}

/**
 * Obtiene un practicante por ID
 */
async function getPracticante(idPracticante) {
  return await practicantesRepository.getPracticanteById(idPracticante);
}

/**
 * Actualiza el estado (activo/inactivo)
 */
async function cambiarEstado(idPracticante, estado) {
  if (!['activo', 'inactivo'].includes(estado)) {
    throw new Error('Estado inválido');
  }
  const result = await practicantesRepository.updateEstado(idPracticante, estado);
  if (result === 0) {
    throw new Error('Practicante no encontrado');
  }
  await mantenimientoService.soltarHorariosFijos();
  return { success: true, aviso: estado === 'inactivo' ? 'baja' : 'alta' };
}

/**
 * Obtiene practicantes de un entrenador
 */
async function getPracticantesByEntrenador(idEntrenador) {
  return await practicantesRepository.getPracticantesByEntrenador(idEntrenador);
}

/**
 * Lista practicantes sin cobro > 0 en el mes actual (deben la cuota)
 */
async function listarSinCobroMes() {
  const practicantes = await practicantesRepository.listarPracticantes();
  const periodo = periodoMes(mesDeHoy());
  if (!periodo) return [];
  
  const sinCobro = [];
  
  for (const p of practicantes) {
    const tieneCobro = await movimientosRepository.tieneCobro(
      p.id_practicante,
      periodo.inicio,
      periodo.fin
    );
    if (!tieneCobro) {
      sinCobro.push({
        nombre: p.nombre,
        estado: p.estado
      });
    }
  }
  
  return sinCobro;
}

module.exports = {
  actualizarCuotaAlDia,
  puedeReservar,
  listarPracticantes,
  getPracticante,
  cambiarEstado,
  getPracticantesByEntrenador,
  listarSinCobroMes,
};
