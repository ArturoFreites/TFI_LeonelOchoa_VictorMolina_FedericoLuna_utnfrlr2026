/**
 * Controlador de mensajes (chat)
 */
const mensajesService = require('../services/mensajesService');

/**
 * POST /api/mensajes
 * Envía un mensaje
 */
async function enviar(req, res, next) {
  try {
    const { id_destinatario, texto } = req.body;

    const result = await mensajesService.enviarMensaje(
      req.session.id_usuario,
      Number(id_destinatario),
      texto
    );

    res.status(201).json({ success: true, idMensaje: result.idMensaje });
  } catch (error) {
    if (error.message.includes('debe contener')) {
      return res.status(400).json({ error: error.message });
    }
    next(error);
  }
}

/**
 * GET /api/mensajes/:idUsuario
 * Obtiene mensajes entre el usuario actual y otro usuario
 */
async function getMensajes(req, res, next) {
  try {
    const idOtroUsuario = Number(req.params.idUsuario);
    const mensajes = await mensajesService.getMensajes(
      req.session.id_usuario,
      idOtroUsuario,
      req.session.id_usuario
    );
    res.json({ mensajes });
  } catch (error) {
    if (error.message.includes('permiso')) {
      return res.status(403).json({ error: error.message });
    }
    next(error);
  }
}

/**
 * GET /api/mensajes
 * Lista las conversaciones del usuario actual
 */
async function getConversaciones(req, res, next) {
  try {
    const conversaciones = await mensajesService.getConversaciones(req.session.id_usuario);
    res.json({ conversaciones });
  } catch (error) {
    next(error);
  }
}

/**
 * DELETE /api/mensajes/:id
 * Elimina un mensaje (solo el autor)
 */
async function eliminar(req, res, next) {
  try {
    const idMensaje = Number(req.params.id);
    await mensajesService.eliminarMensaje(idMensaje, req.session.id_usuario);
    res.json({ success: true });
  } catch (error) {
    if (error.message.includes('eliminar')) {
      return res.status(403).json({ error: error.message });
    }
    next(error);
  }
}

module.exports = {
  enviar,
  getMensajes,
  getConversaciones,
  eliminar,
};
