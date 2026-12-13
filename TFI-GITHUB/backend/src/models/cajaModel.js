/**
 * Caja SSR — SQL y reglas idénticas al monolito paginas/caja (cuota, cobros, pagos).
 */
const db = require('../config/database');

async function listarPracticantes() {
  const [filas] = await db.query(
    'SELECT p.id_practicante, u.nombre FROM PRACTICANTE p JOIN USUARIO u ON u.id_usuario = p.id_usuario ORDER BY u.nombre'
  );
  return filas;
}

async function totalesDelPeriodo(inicio, fin) {
  const [filas] = await db.query(
    'SELECT ' +
      "COALESCE(SUM(CASE WHEN tipo = 'cobro' THEN monto ELSE 0 END), 0) AS cobros, " +
      "COALESCE(SUM(CASE WHEN tipo = 'pago' THEN monto ELSE 0 END), 0) AS pagos " +
      'FROM MOVIMIENTO WHERE fecha >= ? AND fecha < ?',
    [inicio, fin]
  );
  return {
    cobros: Number(filas[0].cobros),
    pagos: Number(filas[0].pagos),
  };
}

async function leerValorCuota() {
  const [filas] = await db.query('SELECT valor FROM CUOTA WHERE id_cuota = 1');
  if (filas.length === 0) return null;
  return Number(filas[0].valor);
}

async function guardarValorCuota(valor) {
  await db.query('INSERT INTO CUOTA (id_cuota, valor) VALUES (1, ?) ON DUPLICATE KEY UPDATE valor = ?', [
    valor,
    valor,
  ]);
}

async function montoEsperadoActivos() {
  const valor = await leerValorCuota();
  if (valor != null) {
    const [filas] = await db.query("SELECT COUNT(*) AS n FROM PRACTICANTE WHERE estado = 'activo'");
    return Number(filas[0].n) * valor;
  }
  const [filas] = await db.query(
    'SELECT COALESCE(SUM((' +
      "SELECT m.monto FROM MOVIMIENTO m WHERE m.id_practicante = p.id_practicante " +
      "AND m.tipo = 'cobro' AND m.monto > 0 ORDER BY m.fecha DESC, m.id_movimiento DESC LIMIT 1" +
      ")), 0) AS esperado FROM PRACTICANTE p WHERE p.estado = 'activo'"
  );
  return Number(filas[0].esperado);
}

async function montoPendienteCuota(inicio, fin) {
  const valor = await leerValorCuota();
  if (valor != null) {
    const [filas] = await db.query(
      "SELECT COUNT(*) AS n FROM PRACTICANTE p WHERE p.estado = 'activo' " +
        'AND NOT EXISTS (' +
        'SELECT 1 FROM MOVIMIENTO c WHERE c.id_practicante = p.id_practicante ' +
        "AND c.tipo = 'cobro' AND c.monto > 0 AND c.fecha >= ? AND c.fecha < ?" +
        ')',
      [inicio, fin]
    );
    return Number(filas[0].n) * valor;
  }
  const [filas] = await db.query(
    'SELECT COALESCE(SUM((' +
      "SELECT m.monto FROM MOVIMIENTO m WHERE m.id_practicante = p.id_practicante " +
      "AND m.tipo = 'cobro' AND m.monto > 0 ORDER BY m.fecha DESC, m.id_movimiento DESC LIMIT 1" +
      ")), 0) AS pendiente FROM PRACTICANTE p WHERE p.estado = 'activo' " +
      'AND NOT EXISTS (' +
      'SELECT 1 FROM MOVIMIENTO c WHERE c.id_practicante = p.id_practicante ' +
      "AND c.tipo = 'cobro' AND c.monto > 0 AND c.fecha >= ? AND c.fecha < ?" +
      ')',
    [inicio, fin]
  );
  return Number(filas[0].pendiente);
}

async function existePracticante(idPracticante) {
  const [filas] = await db.query('SELECT id_practicante FROM PRACTICANTE WHERE id_practicante = ?', [
    idPracticante,
  ]);
  return filas.length > 0;
}

async function insertarPago({ idUsuario, fecha, concepto, monto, metodo }) {
  await db.query(
    'INSERT INTO MOVIMIENTO (id_usuario, id_practicante, fecha, concepto, monto, metodo_pago, tipo) VALUES (?, NULL, ?, ?, ?, ?, ?)',
    [idUsuario, fecha, concepto, monto, metodo, 'pago']
  );
}

async function insertarCobro({ idUsuario, idPracticante, fecha, concepto, monto, metodo }) {
  const conexion = await db.getConnection();
  try {
    await conexion.beginTransaction();
    await conexion.query(
      'INSERT INTO MOVIMIENTO (id_usuario, id_practicante, fecha, concepto, monto, metodo_pago, tipo) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [idUsuario, idPracticante, fecha, concepto, monto, metodo, 'cobro']
    );
    await conexion.query(
      'UPDATE PRACTICANTE SET cuota_al_dia = (' +
        'SELECT IF(COUNT(*) > 0, 1, 0) FROM MOVIMIENTO ' +
        'WHERE id_practicante = ? AND tipo = ? AND monto > 0 ' +
        "AND fecha >= DATE_FORMAT(CURDATE(), '%Y-%m-01') " +
        "AND fecha < DATE_ADD(DATE_FORMAT(CURDATE(), '%Y-%m-01'), INTERVAL 1 MONTH)" +
        ') WHERE id_practicante = ?',
      [idPracticante, 'cobro', idPracticante]
    );
    await conexion.commit();
  } catch (error) {
    await conexion.rollback();
    throw error;
  } finally {
    conexion.release();
  }
}

const METODOS = ['efectivo', 'debito', 'credito', 'billetera virtual'];

function montoValido(valor) {
  return Number.isFinite(valor) && valor > 0 && valor <= 99999999.99;
}

function fechaValida(valor) {
  const partes = /^(\d{4})-(\d{2})-(\d{2})$/.exec(valor);
  if (!partes) return false;
  const anio = Number(partes[1]);
  const mes = Number(partes[2]);
  const dia = Number(partes[3]);
  const fecha = new Date(Date.UTC(anio, mes - 1, dia));
  return fecha.getUTCFullYear() === anio && fecha.getUTCMonth() === mes - 1 && fecha.getUTCDate() === dia;
}

function pesos(valor) {
  const n = Math.round(Number(valor) * 100) / 100;
  const negativo = n < 0;
  const fijo = Math.abs(n).toFixed(2);
  const partes = fijo.split('.');
  const entero = partes[0].replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return (negativo ? '-$\u00a0' : '$\u00a0') + entero + ',' + partes[1];
}

function metodosDePago() {
  return METODOS.slice();
}

async function datosDeCaja(mesPedido, mesDeHoy, periodoMes) {
  const practicantes = await listarPracticantes();
  const pedido = mesPedido || mesDeHoy();
  const periodo = periodoMes(pedido);
  const valorCuota = await leerValorCuota();
  if (!periodo) {
    return { practicantes, periodo: null, totales: null, esperado: null, pendiente: null, valorCuota };
  }
  const totales = await totalesDelPeriodo(periodo.inicio, periodo.fin);
  const esperado = await montoEsperadoActivos();
  const pendiente = await montoPendienteCuota(periodo.inicio, periodo.fin);
  return { practicantes, periodo, totales, esperado, pendiente, valorCuota };
}

async function guardarCuota(cuerpo) {
  const valor = Number(cuerpo.valor);
  if (!montoValido(valor)) return 'monto';
  await guardarValorCuota(Math.round(valor * 100) / 100);
  return 'cuota';
}

function prepararMovimiento(idUsuario, cuerpo) {
  const tipo = String(cuerpo.tipo || '') === 'pago' ? 'pago' : 'cobro';
  const fecha = String(cuerpo.fecha || '');
  const concepto = String(cuerpo.concepto || '').trim();
  const monto = Number(cuerpo.monto);
  if (!fechaValida(fecha)) return { aviso: 'fecha', tipo };
  if (concepto === '' || concepto.length > 160) return { aviso: 'concepto', tipo };
  if (!montoValido(monto)) return { aviso: 'monto', tipo };

  const metodo = String(cuerpo.metodo_pago || '');
  if (!METODOS.includes(metodo)) return { aviso: 'metodo', tipo };

  if (tipo === 'pago') {
    return {
      tipo,
      movimiento: { idUsuario, fecha, concepto, monto, metodo },
    };
  }

  const idPracticante = Number(cuerpo.id_practicante);
  if (!Number.isInteger(idPracticante) || idPracticante <= 0) return { aviso: 'practicante', tipo };
  return {
    tipo,
    movimiento: { idUsuario, idPracticante, fecha, concepto, monto, metodo },
  };
}

async function guardarMovimiento(preparado) {
  if (preparado.tipo === 'pago') {
    await insertarPago(preparado.movimiento);
    return 'guardado';
  }
  if (!(await existePracticante(preparado.movimiento.idPracticante))) return 'falta';
  await insertarCobro(preparado.movimiento);
  return 'guardado';
}

module.exports = {
  datosDeCaja,
  existePracticante,
  guardarCuota,
  guardarMovimiento,
  guardarValorCuota,
  insertarCobro,
  insertarPago,
  leerValorCuota,
  listarPracticantes,
  metodosDePago,
  montoEsperadoActivos,
  montoPendienteCuota,
  montoValido,
  pesos,
  prepararMovimiento,
  totalesDelPeriodo,
};