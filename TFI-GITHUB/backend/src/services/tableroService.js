/**
 * Servicio de tableros (dashboard) para cada rol
 */
const tableroRepository = require('../repositories/tableroRepository');

/**
 * Obtiene el día actual en formato del original (lunes, martes, etc.)
 */
function getDiaHoy() {
  const dias = ['domingo', 'lunes', 'martes', 'miercoles', 'jueves', 'viernes', 'sabado'];
  const hoy = new Date();
  return dias[hoy.getDay()];
}

/**
 * Agrupa practicantes aceptados por turno
 */
function agruparPorTurno(aceptados) {
  const grupos = {};
  for (const item of aceptados) {
    if (!grupos[item.id_turno]) {
      grupos[item.id_turno] = [];
    }
    grupos[item.id_turno].push(item.nombre);
  }
  return grupos;
}

/**
 * Obtiene el tablero completo del administrador
 */
async function getTableroAdmin() {
  const dia = getDiaHoy();
  
  const [
    morosos,
    cobrado,
    esperado,
    pendientes,
    turnosHoy,
    aceptadosHoy,
    recuperaciones
  ] = await Promise.all([
    tableroRepository.getPracticantesMorosos(),
    tableroRepository.getTotalCobradoMes(),
    tableroRepository.getMontoEsperadoActivos(),
    tableroRepository.getSolicitudesPendientes(),
    tableroRepository.getTurnosHoy(dia),
    tableroRepository.getAceptadosHoy(dia),
    tableroRepository.getRecuperacionesHoy()
  ]);
  
  const aceptadosPorTurno = agruparPorTurno(aceptadosHoy);
  
  // Agregar nombres y lugares a cada turno
  const turnosConDetalle = turnosHoy.map(turno => {
    const nombres = aceptadosPorTurno[turno.id_turno] || [];
    const lugares = turno.cupo - nombres.length;
    
    return {
      ...turno,
      aceptados: nombres,
      lugares: lugares < 0 ? 0 : lugares
    };
  });
  
  return {
    cifras: {
      esperado,
      cobrado,
      deben: morosos.length,
      pendientes
    },
    morosos,
    dia,
    turnosHoy: turnosConDetalle,
    recuperaciones
  };
}

/**
 * Obtiene el tablero del entrenador
 */
async function getTableroEntrenador(idUsuario) {
  // Obtener id_entrenador del usuario
  const entrenadoresRepository = require('../repositories/entrenadoresRepository');
  const entrenador = await entrenadoresRepository.getEntrenadorByUsuarioId(idUsuario);
  const idEntrenador = entrenador?.id_entrenador;
  
  if (!idEntrenador) {
    return {
      error: 'Esta sesión no tiene entrenador'
    };
  }
  
  const dia = getDiaHoy();
  
  const [
    turnosHoy,
    aceptadosHoy,
    recuperaciones,
    pendientes,
    aCargo
  ] = await Promise.all([
    tableroRepository.getTurnosHoyEntrenador(idEntrenador, dia),
    tableroRepository.getAceptadosHoyEntrenador(idEntrenador, dia),
    tableroRepository.getRecuperacionesHoyEntrenador(idEntrenador),
    tableroRepository.getSolicitudesPendientesEntrenador(idEntrenador),
    tableroRepository.getPracticantesACargo(idEntrenador)
  ]);
  
  const aceptadosPorTurno = agruparPorTurno(aceptadosHoy);
  
  const turnosConDetalle = turnosHoy.map(turno => {
    const nombres = aceptadosPorTurno[turno.id_turno] || [];
    const lugares = turno.cupo - nombres.length;
    
    return {
      ...turno,
      aceptados: nombres,
      lugares: lugares < 0 ? 0 : lugares
    };
  });
  
  return {
    dia,
    turnosHoy: turnosConDetalle,
    recuperaciones,
    pendientes,
    aCargo
  };
}

/**
 * Obtiene el tablero del practicante
 */
async function getTableroPracticante(idUsuario) {
  // Obtener id_practicante del usuario
  const practicantesRepository = require('../repositories/practicantesRepository');
  const practicante = await practicantesRepository.getPracticanteByUsuarioId(idUsuario);
  
  if (!practicante) {
    return {
      error: 'Esta sesión no tiene practicante'
    };
  }
  
  const [
    solicitudes,
    consultas,
    cuotaAlDia
  ] = await Promise.all([
    tableroRepository.getSolicitudesPracticante(practicante.id_practicante),
    tableroRepository.getConsultasPracticante(practicante.id_practicante),
    tableroRepository.getCuotaAlDia(practicante.id_practicante)
  ]);
  
  return {
    cuotaAlDia: Boolean(cuotaAlDia),
    solicitudes,
    consultas
  };
}

module.exports = {
  getTableroAdmin,
  getTableroEntrenador,
  getTableroPracticante
};
