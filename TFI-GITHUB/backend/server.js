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

// Fallback para SPA: cualquier ruta no encontrada devuelve ingreso.html
// (esto permite que el frontend maneje sus propias rutas)
app.get('*', (req, res) => {
  // Si es una petición a un archivo que no existe, devolver 404
  if (req.path.includes('.')) {
    return res.status(404).json({ error: 'Archivo no encontrado' });
  }
  res.sendFile(path.join(paginasDir, 'ingreso.html'));
});

// Middleware de manejo de errores (debe ir al final)
app.use(errorHandler);

// Iniciar servidor
app.listen(puerto, () => {
  console.log(`Atlas publica las páginas en http://localhost:${puerto}`);
  console.log(`API REST disponible en http://localhost:${puerto}/api`);
  console.log(`Entorno: ${env.nodeEnv}`);
});
