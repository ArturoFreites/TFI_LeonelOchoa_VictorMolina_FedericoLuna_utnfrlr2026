/**
 * Modelo de practicantes — acceso a datos y lógica de negocio.
 */
const db = require('../config/database');
const movimientosModel = require('./movimientosModel');
const mantenimientoModel = require('./mantenimientoModel');
const { periodoMes, mesDeHoy } = require('../utils/dateHelpers');

/**
 * Crea un nuevo practicante
 */
async function createPracticante(idUsuario, idEntrenador, estado = 'activo') {
  const [result] = await db.query(
    'INSERT INTO PRACTICANTE (id_usuario, id_entrenador, estado) VALUES (?, ?, ?)',
    [idUsuario, idEntrenador, estado]
  );
  return result.insertId;
}

/**
 * Lista todos los practicantes con su información
 */
async function listarPracticantes() {
  const [rows] = await db.query(`
    SELECT 
      p.id_practicante, 
      p.id_usuario, 
      p.id_entrenador, 
      p.estado, 
      p.cuota_al_dia,
      u.nombre, 
      u.correo,
      e_usuario.nombre as nombre_entrenador
    FROM PRACTICANTE p 
    JOIN USUARIO u ON u.id_usuario = p.id_usuario
    JOIN ENTRENADOR e ON e.id_entrenador = p.id_entrenador
    JOIN USUARIO e_usuario ON e_usuario.id_usuario = e.id_usuario
    ORDER BY u.nombre
  `);
  return rows;
}

/**
 * Obtiene un practicante por su ID
 */
async function getPracticanteById(idPracticante) {
  const [rows] = await db.query(
    `SELECT 
      p.id_practicante, 
      p.id_usuario, 
      p.id_entrenador, 
      p.estado, 
      p.cuota_al_dia,
      u.nombre, 
      u.correo
    FROM PRACTICANTE p 
    JOIN USUARIO u ON u.id_usuario = p.id_usuario 
    WHERE p.id_practicante = ?`,
    [idPracticante]
  );
  return rows[0] || null;
}

/**
 * Obtiene el practicante por id_usuario
 */
async function getPracticanteByUsuarioId(idUsuario) {
  const [rows] = await db.query(
    'SELECT id_practicante, id_entrenador, estado, cuota_al_dia FROM PRACTICANTE WHERE id_usuario = ?',
    [idUsuario]
  );
  return rows[0] || null;
}

/**
 * Actualiza el estado de un practicante
 */
async function updateEstado(idPracticante, estado) {
  const [result] = await db.query('UPDATE PRACTICANTE SET estado = ? WHERE id_practicante = ?', [
    estado,
    idPracticante,
  ]);
  return result.affectedRows;
}

/**
 * Actualiza la bandera de cuota_al_dia
 */
async function updateCuotaAlDia(idPracticante, cuotaAlDia) {
  await db.query('UPDATE PRACTICANTE SET cuota_al_dia = ? WHERE id_practicante = ?', [
    cuotaAlDia ? 1 : 0,
    idPracticante,
  ]);
}

/**
 * Obtiene los practicantes de un entrenador específico
 */
async function getPracticantesByEntrenador(idEntrenador) {
  const [rows] = await db.query(
    `SELECT 
      p.id_practicante, 
      p.estado, 
      p.cuota_al_dia,
      u.nombre, 
      u.correo
    FROM PRACTICANTE p 
    JOIN USUARIO u ON u.id_usuario = p.id_usuario 
    WHERE p.id_entrenador = ?
    ORDER BY u.nombre`,
    [idEntrenador]
  );
  return rows;
}

/**
 * Actualiza el estado de cuota al día de un practicante
 * Lógica consolidada: tiene cuota al día si tiene al menos un cobro > 0 en el mes actual
 */
async function actualizarCuotaAlDia(idPracticante) {
  const periodo = periodoMes(mesDeHoy());
  if (!periodo) return;

  const tieneCobroMes = await movimientosModel.tieneCobro(
    idPracticante,
    periodo.inicio,
    periodo.fin
  );
  await updateCuotaAlDia(idPracticante, tieneCobroMes);
}

/**
 * Verifica si un practicante cumple requisitos para solicitar horarios
 */
async function puedeReservar(idPracticante) {
  const practicante = await getPracticanteById(idPracticante);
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
 * Obtiene un practicante por ID
 */
async function getPracticante(idPracticante) {
  return await getPracticanteById(idPracticante);
}

/**
 * Actualiza el estado (activo/inactivo)
 */
async function cambiarEstado(idPracticante, estado) {
  if (!['activo', 'inactivo'].includes(estado)) {
    throw new Error('Estado inválido');
  }
  const result = await updateEstado(idPracticante, estado);
  if (result === 0) {
    throw new Error('Practicante no encontrado');
  }
  await mantenimientoModel.soltarHorariosFijos();
  return { success: true, aviso: estado === 'inactivo' ? 'baja' : 'alta' };
}

module.exports = {
  createPracticante,
  listarPracticantes,
  getPracticanteById,
  getPracticanteByUsuarioId,
  updateEstado,
  updateCuotaAlDia,
  getPracticantesByEntrenador,
  actualizarCuotaAlDia,
  puedeReservar,
  getPracticante,
  cambiarEstado,
};
