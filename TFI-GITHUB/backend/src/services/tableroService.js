/**
 * Servicio de tableros (dashboard) para cada rol
 */
const tableroRepository = require('../repositories/tableroRepository');
const mantenimientoService = require('./mantenimientoService');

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
  await mantenimientoService.prepararInicio();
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
  await mantenimientoService.prepararInicio();
  const entrenadoresRepository = require('../repositories/entrenadoresRepository');
  const entrenador = await entrenadoresRepository.getEntrenadorByUsuarioId(idUsuario);
  const idEntrenador = entrenador?.id_entrenador;
  
  if (!idEntrenador) {
    return {
      error: 'Esta sesión no tiene entrenador.'
    };
  }
  
  const dia = getDiaHoy();
  
  const [
    turnosHoy,
    aceptadosHoy,
    recuperaciones,
    pendientes,
    aCargo,
    deben,
    sugeridos
  ] = await Promise.all([
    tableroRepository.getTurnosHoyEntrenador(idEntrenador, dia),
    tableroRepository.getAceptadosHoyEntrenador(idEntrenador, dia),
    tableroRepository.getRecuperacionesHoyEntrenador(idEntrenador),
    tableroRepository.getSolicitudesPendientesEntrenador(idEntrenador),
    tableroRepository.getPracticantesACargo(idEntrenador),
    tableroRepository.getDebenEntrenador(idEntrenador),
    tableroRepository.getSugeridosEntrenador(idEntrenador)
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
    aCargo,
    deben,
    sugeridos
  };
}

/**
 * Obtiene el tablero del practicante
 */
async function getTableroPracticante(idUsuario) {
  await mantenimientoService.prepararInicio();
  const persona = await tableroRepository.getInicioPracticante(idUsuario);
  if (!persona) {
    return { error: 'Esta sesión no tiene practicante.' };
  }
  const dia = getDiaHoy();
  const turnos = await tableroRepository.getTurnosAceptadosPracticante(idUsuario);
  const deHoy = turnos.filter((fila) => fila.dia === dia);
  const tomadas = new Set(await tableroRepository.getHorasOcupadasHoy(idUsuario, dia));
  const hechas = await tableroRepository.getRecuperacionesDeHoy(idUsuario);
  const hoy = [];
  for (const fijo of deHoy) {
    const hecho = hechas.find((fila) => fila.id_turno === fijo.id_turno);
    if (hecho) {
      hoy.push({ ...fijo, recuperado: { hora: hecho.hora, motivo: hecho.motivo }, opciones: [] });
      continue;
    }
    const despues = await tableroRepository.getTurnosPosteriores(fijo.id_turno);
    const opciones = despues.filter(
      (fila) => fila.cupo - fila.aceptadas + Number(fila.se_van) - Number(fila.llegan) > 0 && !tomadas.has(fila.hora)
    );
    hoy.push({ ...fijo, recuperado: null, opciones });
  }
  return {
    dia,
    persona: {
      id_practicante: persona.id_practicante,
      entrenador: persona.entrenador,
      id_entrenador_usuario: persona.id_entrenador_usuario,
      cuota_al_dia: Boolean(persona.cuota_al_dia),
      adeudado: Number(persona.adeudado)
    },
    turnos,
    hoy,
    rutinas: [],
    ejercicios: 0
  };
}

module.exports = {
  getTableroAdmin,
  getTableroEntrenador,
  getTableroPracticante
};
