/**
 * Servicio de mensajes (chat)
 */
const mensajesRepository = require('../repositories/mensajesRepository');

/**
 * Envía un mensaje
 */
async function enviarMensaje(idAutor, idDestinatario, texto) {
  if (!texto || texto.trim() === '' || texto.length > 255) {
    throw new Error('El mensaje debe contener entre 1 y 255 caracteres');
  }

  const idMensaje = await mensajesRepository.createMensaje(idAutor, idDestinatario, texto.trim());
  return { idMensaje };
}

/**
 * Obtiene mensajes entre dos usuarios
 * Verifica autorización: solo los participantes pueden leer
 */
async function getMensajes(idUsuario1, idUsuario2, idSolicitante) {
  // Verificar que el solicitante sea uno de los dos usuarios
  if (idSolicitante !== idUsuario1 && idSolicitante !== idUsuario2) {
    throw new Error('No tiene permiso para leer esta conversación');
  }

  return await mensajesRepository.getMensajesEntreUsuarios(idUsuario1, idUsuario2);
}

/**
 * Lista las conversaciones de un usuario
 */
async function getConversaciones(idUsuario) {
  return await mensajesRepository.getConversacionesUsuario(idUsuario);
}

/**
 * Elimina un mensaje (solo el autor puede eliminarlo)
 */
async function eliminarMensaje(idMensaje, idUsuario) {
  // Verificar que el usuario sea el autor del mensaje
  const affectedRows = await mensajesRepository.deleteMensaje(idMensaje, idUsuario);
  if (affectedRows === 0) {
    throw new Error('No se puede eliminar el mensaje (no existe o no eres el autor)');
  }
  return { success: true };
}

module.exports = {
  enviarMensaje,
  getMensajes,
  getConversaciones,
  eliminarMensaje,
};
