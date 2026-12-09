/**
 * Carga y valida las variables de entorno desde .env
 */
require('dotenv').config();

module.exports = {
  port: process.env.PORT || 3000,
  nodeEnv: process.env.NODE_ENV || 'development',
  db: {
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'atlas',
  },
  session: {
    secret: process.env.SESSION_SECRET || 'atlas-sesion',
  },
};
