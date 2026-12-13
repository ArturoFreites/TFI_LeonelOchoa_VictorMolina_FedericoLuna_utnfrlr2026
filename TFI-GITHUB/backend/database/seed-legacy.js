/**
 * Misma semilla que seed.js pero en la base atlas_legacy (referencia aa8d4f4 en :3001).
 */
process.env.DB_NAME = 'atlas_legacy';
process.env.ATLAS_DB_NAME = 'atlas_legacy';
require('./seed');