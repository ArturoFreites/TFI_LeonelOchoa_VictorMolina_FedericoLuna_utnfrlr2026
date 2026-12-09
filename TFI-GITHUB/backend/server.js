/**
 * Atlas - Gimnasio de levantamiento libre
 * Servidor web con arquitectura en capas:
 * - config: configuración (base de datos, variables de entorno)
 * - middlewares: autenticación, autorización, manejo de errores, rate limiting
 * - repositories: acceso a datos (SQL)
 * - services: lógica de negocio
 * - controllers: manejo de peticiones HTTP (JSON)
 * - routes: definición de endpoints
 */

const express = require('express');
const session = require('express-session');
const path = require('path');
const env = require('./src/config/env');
const { errorHandler } = require('./src/middlewares/errorHandler');
const { apiLimiter } = require('./src/middlewares/rateLimiter');
const apiRoutes = require('./src/routes');
const db = require('./src/config/database');

const app = express();
const puerto = env.port;
const paginasDir = path.join(__dirname, '..', 'frontend');

// Middleware para parsear JSON y form data
app.use(express.json());
app.use(express.urlencoded({ extended: false }));

// Configuración de sesión con secret desde .env
app.use(
  session({
    secret: env.session.secret,
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      secure: env.nodeEnv === 'production', // HTTPS en producción
      maxAge: 24 * 60 * 60 * 1000, // 24 horas
    },
  })
);

// API REST bajo /api con rate limiting
app.use('/api', apiLimiter, apiRoutes);

// Búsqueda de chat, la misma ruta que usa atlas-tablas.js en el original.
app.get('/conversacion/buscar', async (req, res) => {
  if (!req.session || !req.session.id_usuario) {
    res.status(401).json({ personas: [] });
    return;
  }
  const q = String(req.query.q || '').trim();
  if (q === '') {
    res.json({ personas: [] });
    return;
  }
  try {
    const [filas] = await db.query(
      'SELECT id_usuario, nombre FROM USUARIO WHERE id_usuario <> ? AND nombre LIKE ? ORDER BY nombre LIMIT 20',
      [req.session.id_usuario, '%' + q + '%']
    );
    res.json({ personas: filas });
  } catch (error) {
    res.status(500).json({ personas: [] });
  }
});

// Las direcciones viejas abren la caja, igual que el original.
app.get('/administrador/cobro.html', (req, res) => {
  res.redirect(303, '/administrador/caja.html#cobro');
});
app.get('/administrador/pago.html', (req, res) => {
  res.redirect(303, '/administrador/caja.html#cobro');
});
app.get('/administrador/mes.html', (req, res) => {
  let destino = '/administrador/caja.html';
  if (req.query.mes) destino += '?mes=' + encodeURIComponent(String(req.query.mes));
  res.redirect(303, destino + '#mes');
});
app.get('/entrenador/consultas.html', (req, res) => {
  const aviso = ['guardada', 'falta', 'ajena'].includes(String(req.query.aviso || '')) ? req.query.aviso : '';
  res.redirect(303, '/entrenador/menu.html' + (aviso === '' ? '' : '?aviso=' + aviso));
});
app.get('/practicante/consulta.html', (req, res) => {
  const aviso = ['enviada', 'invalida', 'sin_entrenador'].includes(String(req.query.aviso || '')) ? req.query.aviso : '';
  res.redirect(303, '/practicante/menu.html' + (aviso === '' ? '' : '?aviso=' + aviso));
});

// Servir archivos estáticos del frontend
app.use(express.static(paginasDir));

// Ruta raíz: sirve ingreso.html
app.get('/', (req, res) => {
  res.sendFile(path.join(paginasDir, 'ingreso.html'));
});

// Ruta de salida (destruye sesión)
app.get('/salir', (req, res) => {
  req.session.destroy(() => {
    res.redirect('/');
  });
});

// Catch all para 404
app.use((req, res) => {
  res.status(404).json({ error: 'Ruta no encontrada' });
});

// Middleware de manejo de errores (debe ir al final)
app.use(errorHandler);

// Iniciar servidor
app.listen(puerto, () => {
  console.log(`Atlas publica las páginas en http://localhost:${puerto}`);
  console.log(`API REST disponible en http://localhost:${puerto}/api`);
  console.log(`Entorno: ${env.nodeEnv}`);
});
