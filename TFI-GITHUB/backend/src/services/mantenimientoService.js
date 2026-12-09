/**
 * Tareas del inicio original: soltar horarios fijos y vencer consultas y mensajes.
 */
const db = require('../config/database');

function parUsuarios(idUno, idDos) {
  const a = Number(idUno);
  const b = Number(idDos);
  return a < b ? [a, b] : [b, a];
}

/**
 * Lleva cada consulta al chat y borra consultas y mensajes de más de 7 días.
 * Se ejecuta al abrir el inicio, igual que el original.
 */
async function borrarConsultasVencidas() {
  const [filas] = await db.query(
    'SELECT c.id_consulta, c.pregunta, c.respuesta, c.fecha, ' +
      'p.id_usuario AS id_practicante_usuario, e.id_usuario AS id_entrenador_usuario ' +
      'FROM CONSULTA c ' +
      'JOIN PRACTICANTE p ON p.id_practicante = c.id_practicante ' +
      'JOIN ENTRENADOR e ON e.id_entrenador = c.id_entrenador ' +
      'ORDER BY c.fecha ASC, c.id_consulta ASC'
  );

  for (const fila of filas) {
    const [a, b] = parUsuarios(fila.id_practicante_usuario, fila.id_entrenador_usuario);
    await db.query(
      'INSERT INTO MENSAJE (id_usuario_a, id_usuario_b, id_autor, texto, fecha) VALUES (?, ?, ?, ?, ?)',
      [a, b, fila.id_practicante_usuario, fila.pregunta, fila.fecha]
    );
    if (fila.respuesta) {
      await db.query(
        'INSERT INTO MENSAJE (id_usuario_a, id_usuario_b, id_autor, texto, fecha) VALUES (?, ?, ?, ?, ?)',
        [a, b, fila.id_entrenador_usuario, fila.respuesta, fila.fecha]
      );
    }
    await db.query('DELETE FROM CONSULTA WHERE id_consulta = ?', [fila.id_consulta]);
  }

  await db.query('DELETE FROM CONSULTA WHERE fecha < DATE_SUB(NOW(), INTERVAL 7 DAY)');
  await db.query('DELETE FROM MENSAJE WHERE fecha < DATE_SUB(NOW(), INTERVAL 7 DAY)');
}

/**
 * Suelta el horario fijo si la ficha está inactiva o si este mes no tiene un cobro mayor que 0.
 */
async function soltarHorariosFijos() {
  await db.query(
    'UPDATE SOLICITUD s JOIN PRACTICANTE p ON p.id_practicante = s.id_practicante ' +
      "SET s.estado = 'rechazada' WHERE s.estado IN ('aceptada', 'baja_pedida') AND (" +
      "p.estado = 'inactivo' OR NOT EXISTS (" +
      'SELECT 1 FROM MOVIMIENTO m WHERE m.id_practicante = p.id_practicante AND m.tipo = \'cobro\' AND m.monto > 0 ' +
      "AND m.fecha >= DATE_FORMAT(CURDATE(), '%Y-%m-01') " +
      "AND m.fecha < DATE_ADD(DATE_FORMAT(CURDATE(), '%Y-%m-01'), INTERVAL 1 MONTH)))"
  );
}

async function prepararInicio() {
  await borrarConsultasVencidas();
  await soltarHorariosFijos();
}

module.exports = {
  borrarConsultasVencidas,
  soltarHorariosFijos,
  prepararInicio,
};
