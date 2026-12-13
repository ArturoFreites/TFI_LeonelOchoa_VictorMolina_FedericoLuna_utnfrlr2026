/**
 * Rutas SSR (menús, formularios POST, chat). Equivalente a registrarPaginas del monolito.
 */
const { protegerRol, aplicarMantenimiento, prepararRespuesta } = require('../../middlewares/webSession');

const sesionController = require('../../controllers/sesionController');
const altasController = require('../../controllers/altasController');
const fichasController = require('../../controllers/fichasController');
const rutinasController = require('../../controllers/rutinasController');
const asignacionesController = require('../../controllers/asignacionesController');
const agendaController = require('../../controllers/agendaController');
const horariosController = require('../../controllers/horariosController');
const solicitudesController = require('../../controllers/solicitudesController');
const chatController = require('../../controllers/chatController');
const iniciosController = require('../../controllers/iniciosController');
const cajaController = require('../../controllers/cajaController');
const ejerciciosController = require('../../controllers/ejerciciosController');

module.exports = function mountWebRoutes(app) {
  app.use(protegerRol, aplicarMantenimiento, prepararRespuesta);

  sesionController.register(app);
  altasController.register(app);
  fichasController.register(app);
  rutinasController.register(app);
  asignacionesController.register(app);
  agendaController.register(app);
  horariosController.register(app);
  solicitudesController.register(app);
  chatController.register(app);
  iniciosController.register(app);
  cajaController.register(app);
  ejerciciosController.register(app);
};