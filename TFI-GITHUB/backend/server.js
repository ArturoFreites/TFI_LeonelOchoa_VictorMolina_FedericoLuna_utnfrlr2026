/**
 * Atlas - Gimnasio de levantamiento libre
 * Servidor web con arquitectura MVC:
 * - config: configuración (base de datos, variables de entorno)
 * - models: acceso a datos (SQL) y lógica de negocio
 * - controllers: manejo de peticiones HTTP (pantallas SSR)
 * - routes/web: definición de rutas de página
 * - middlewares: sesión web, manejo de errores
 */

const express = require('express');
const session = require('express-session');
const path = require('path');
const env = require('./src/config/env');
const { errorHandler } = require('./src/middlewares/errorHandler');
const mountWebRoutes = require('./src/routes/web');
require('./config/entorno');

const app = express();
const puerto = env.port;
const paginasDir = path.join(__dirname, '..', 'frontend');

app.use(express.json());
app.use(express.urlencoded({ extended: false }));

app.use(
  session({
    secret: env.session.secret,
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      secure: env.nodeEnv === 'production',
      maxAge: 24 * 60 * 60 * 1000,
    },
  })
);

mountWebRoutes(app);

app.use(express.static(paginasDir));

app.get('/', (req, res) => {
  res.sendFile(path.join(paginasDir, 'ingreso.html'));
});

app.get('/salir', (req, res) => {
  req.session.destroy(() => {
    res.redirect('/');
  });
});

app.use((req, res) => {
  res.status(404).send('No encontrado');
});

app.use(errorHandler);

app.listen(puerto, () => {
  console.log(`Atlas publica las páginas en http://localhost:${puerto}`);
  console.log(`Entorno: ${env.nodeEnv}`);
});