/**
 * Levanta el servidor de referencia aa8d4f4 en el puerto 3001 (atlas_legacy).
 */
const path = require('path');
const legacyRoot = path.join(__dirname, '..', '..', 'atlas-baseline-aa8d4f4', 'TFI-GITHUB', 'backend');

process.chdir(legacyRoot);
process.env.ATLAS_DB_NAME = process.env.ATLAS_DB_NAME || 'atlas_legacy';
process.env.MYSQL_PASSWORD = process.env.MYSQL_PASSWORD || process.env.DB_PASSWORD || 'atlas';

require(path.join(legacyRoot, 'config', 'entorno'));
const app = require(path.join(legacyRoot, 'app'));
const { aplicarIngresosDeEntorno } = require(path.join(legacyRoot, 'config', 'ingresos'));
const { asegurarPerfilesLeonel } = require(path.join(legacyRoot, 'config', 'perfiles'));

const puerto = Number(process.env.LEGACY_PORT || 3001);

aplicarIngresosDeEntorno()
  .then(() => asegurarPerfilesLeonel())
  .catch(() => {})
  .finally(() => {
    app.listen(puerto, '0.0.0.0', () => {
      console.log('Atlas aa8d4f4 (referencia) en http://localhost:' + puerto);
    });
  });