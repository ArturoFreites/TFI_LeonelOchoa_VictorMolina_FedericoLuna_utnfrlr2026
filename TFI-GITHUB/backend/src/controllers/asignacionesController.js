// Unir o sacar una rutina de un practicante a cargo.
const router = require('express').Router();
const base = require('../config/database');
const { entrenadorDeSesion } = require('../utils/entrenador');
const { paginaAsignacion } = require('../views/asignaciones');
const { noSePudoGuardar, noSePudoLeer } = require('../utils/httpErrors');

// Abre la asignación con las rutinas y los practicantes de la sesión.
router.get('/entrenador/asignacion.html', async (req, res) => {
  try {
    const avisos = { sacada: 'Quedó sacada.' };
    const aviso = Object.hasOwn(avisos, req.query.aviso) ? avisos[req.query.aviso] : '';
    await paginaAsignacion(req, res, aviso);
  } catch (error) {
    noSePudoLeer(res, error);
  }
});

// Asigna una rutina de este entrenador a un practicante a su cargo. No copia la rutina.
router.post('/entrenador/asignacion', async (req, res) => {
  const idRutina = Number(req.body.id_rutina);
  const idPracticante = Number(req.body.id_practicante);
  if (!Number.isInteger(idRutina) || idRutina <= 0 || !Number.isInteger(idPracticante) || idPracticante <= 0) {
    await paginaAsignacion(req, res, 'Elegí una rutina y un practicante.');
    return;
  }
  const idEntrenador = await entrenadorDeSesion(req.session.id_usuario);
  if (idEntrenador === null) {
    await paginaAsignacion(req, res, 'Esta sesión no tiene entrenador.');
    return;
  }
  try {
    const [rutina] = await base.query(
      'SELECT id_rutina FROM RUTINA WHERE id_rutina = ? AND id_entrenador = ?',
      [idRutina, idEntrenador]
    );
    const [practicante] = await base.query(
      'SELECT id_practicante FROM PRACTICANTE WHERE id_practicante = ? AND id_entrenador = ?',
      [idPracticante, idEntrenador]
    );
    if (rutina.length === 0 || practicante.length === 0) {
      await paginaAsignacion(req, res, 'La rutina o el practicante no son de este entrenador.');
      return;
    }
    await base.query(
      'INSERT INTO ASIGNACION (id_rutina, id_practicante) VALUES (?, ?)',
      [idRutina, idPracticante]
    );
    await paginaAsignacion(req, res, 'Quedó asignada.');
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') {
      await paginaAsignacion(req, res, 'Ese practicante ya tiene esta rutina.');
      return;
    }
    noSePudoGuardar(res, error);
  }
});

// Saca la rutina de un practicante. No anota el entrenamiento: eso queda al terminar la hora.
router.post('/entrenador/asignacion/sacar', async (req, res) => {
  const idAsignacion = Number(req.body.id_asignacion);
  if (req.body.confirmar !== 'si' || !Number.isInteger(idAsignacion) || idAsignacion <= 0) {
    const consulta = Number.isInteger(idAsignacion) && idAsignacion > 0 ? '?sacar=' + idAsignacion : '';
    res.redirect(303, '/entrenador/asignacion.html' + consulta);
    return;
  }
  const idEntrenador = await entrenadorDeSesion(req.session.id_usuario);
  if (idEntrenador === null) {
    await paginaAsignacion(req, res, 'Esta sesión no tiene entrenador.');
    return;
  }
  try {
    const [resultado] = await base.query(
      'DELETE a FROM ASIGNACION a JOIN RUTINA r ON r.id_rutina = a.id_rutina ' +
      'WHERE a.id_asignacion = ? AND r.id_entrenador = ?',
      [idAsignacion, idEntrenador]
    );
    res.redirect(303, '/entrenador/asignacion.html?aviso=' + (resultado.affectedRows === 0 ? '' : 'sacada'));
  } catch (error) {
    noSePudoGuardar(res, error);
  }
});

function register(parent) { parent.use(router); } module.exports = { register };
