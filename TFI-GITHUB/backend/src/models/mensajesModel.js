/**
 * Modelo de mensajes (chat entre usuarios) — acceso a datos y lógica de negocio.
 */
const db = require('../config/database');

/**
 * Crea un nuevo mensaje entre dos usuarios
 * Los IDs se normalizan para que id_usuario_a < id_usuario_b
 */
async function createMensaje(idAutor, idDestinatario, texto) {
  const idA = Math.min(idAutor, idDestinatario);
  const idB = Math.max(idAutor, idDestinatario);
  const [result] = await db.query(
    'INSERT INTO MENSAJE (id_usuario_a, id_usuario_b, id_autor, texto) VALUES (?, ?, ?, ?)',
    [idA, idB, idAutor, texto]
  );
  return result.insertId;
}

/**
 * Obtiene los mensajes entre dos usuarios
 */
async function getMensajesEntreUsuarios(idUsuario1, idUsuario2) {
  const idA = Math.min(idUsuario1, idUsuario2);
  const idB = Math.max(idUsuario1, idUsuario2);
  const [rows] = await db.query(
    `SELECT 
      m.id_mensaje, 
      m.id_autor, 
      m.texto, 
      m.fecha,
      u.nombre as nombre_autor
    FROM MENSAJE m
    JOIN USUARIO u ON u.id_usuario = m.id_autor
    WHERE m.id_usuario_a = ? AND m.id_usuario_b = ?
    ORDER BY m.fecha ASC, m.id_mensaje ASC`,
    [idA, idB]
  );
  return rows;
}

/**
 * Lista las conversaciones de un usuario (últimos mensajes)
 */
async function getConversacionesUsuario(idUsuario) {
  const [rows] = await db.query(
    `SELECT DISTINCT
      CASE 
        WHEN m.id_usuario_a = ? THEN m.id_usuario_b 
        ELSE m.id_usuario_a 
      END as id_otro_usuario,
      u.nombre as nombre_otro_usuario,
      (SELECT texto FROM MENSAJE m2 
       WHERE (m2.id_usuario_a = m.id_usuario_a AND m2.id_usuario_b = m.id_usuario_b)
       ORDER BY m2.fecha DESC, m2.id_mensaje DESC LIMIT 1) as ultimo_mensaje,
      (SELECT fecha FROM MENSAJE m2 
       WHERE (m2.id_usuario_a = m.id_usuario_a AND m2.id_usuario_b = m.id_usuario_b)
       ORDER BY m2.fecha DESC, m2.id_mensaje DESC LIMIT 1) as ultima_fecha
    FROM MENSAJE m
    JOIN USUARIO u ON u.id_usuario = CASE 
      WHEN m.id_usuario_a = ? THEN m.id_usuario_b 
      ELSE m.id_usuario_a 
    END
    WHERE m.id_usuario_a = ? OR m.id_usuario_b = ?
    ORDER BY ultima_fecha DESC`,
    [idUsuario, idUsuario, idUsuario, idUsuario]
  );
  return rows;
}

/**
 * Verifica si un usuario participa en una conversación (autorización)
 */
async function usuarioParticipa(idMensaje, idUsuario) {
  const [rows] = await db.query(
    'SELECT COUNT(*) as total FROM MENSAJE WHERE id_mensaje = ? AND (id_usuario_a = ? OR id_usuario_b = ?)',
    [idMensaje, idUsuario, idUsuario]
  );
  return rows[0].total > 0;
}

/**
 * Elimina un mensaje (solo si el autor lo solicita)
 */
async function deleteMensaje(idMensaje, idAutor) {
  const [result] = await db.query(
    'DELETE FROM MENSAJE WHERE id_mensaje = ? AND id_autor = ?',
    [idMensaje, idAutor]
  );
  return result.affectedRows;
}

/**
 * Envía un mensaje
 */
async function enviarMensaje(idAutor, idDestinatario, texto) {
  if (!texto || texto.trim() === '' || texto.length > 255) {
    throw new Error('El mensaje debe contener entre 1 y 255 caracteres');
  }

  const idMensaje = await createMensaje(idAutor, idDestinatario, texto.trim());
  return { idMensaje };
}

/**
 * Obtiene mensajes entre dos usuarios
 * Verifica autorización: solo los participantes pueden leer
 */
async function getMensajes(idUsuario1, idUsuario2, idSolicitante) {
  if (idSolicitante !== idUsuario1 && idSolicitante !== idUsuario2) {
    throw new Error('No tiene permiso para leer esta conversación');
  }

  return await getMensajesEntreUsuarios(idUsuario1, idUsuario2);
}

/**
 * Lista las conversaciones de un usuario
 */
async function getConversaciones(idUsuario) {
  return await getConversacionesUsuario(idUsuario);
}

/**
 * Elimina un mensaje (solo el autor puede eliminarlo)
 */
async function eliminarMensaje(idMensaje, idUsuario) {
  const affectedRows = await deleteMensaje(idMensaje, idUsuario);
  if (affectedRows === 0) {
    throw new Error('No se puede eliminar el mensaje (no existe o no eres el autor)');
  }
  return { success: true };
}

module.exports = {
  createMensaje,
  getMensajesEntreUsuarios,
  getConversacionesUsuario,
  usuarioParticipa,
  deleteMensaje,
  enviarMensaje,
  getMensajes,
  getConversaciones,
  eliminarMensaje,
};
