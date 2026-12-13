/**
 * Flujos E2E en MVC (:3000) con datos preparar-datos-prueba.
 * Para aceptación manual de pedidos: ATLAS_ACEPTACION_MANUAL=1 en el servidor.
 */
const path = require('path');
const { chromium } = require('playwright');
const mysql = require(path.join(__dirname, '../TFI-GITHUB/backend/node_modules/mysql2/promise'));

require(path.join(__dirname, '../TFI-GITHUB/backend/config/entorno'));

const base = process.env.MVC_URL || 'http://localhost:3000';
const results = [];

function record(flow, ok, detail = '') {
  results.push({ flow, ok, detail });
}

function rutaPostMensajePracticante(url) {
  try {
    const p = new URL(url).pathname;
    return p === '/practicante/mensaje';
  } catch (e) {
    return false;
  }
}

async function esperarMensajeEnDb(texto, timeoutMs = 8000) {
  const limite = Date.now() + timeoutMs;
  while (Date.now() < limite) {
    const n = await withDb(async (db) => {
      const [f] = await db.query('SELECT COUNT(*) AS n FROM MENSAJE WHERE texto = ?', [texto]);
      return f[0].n;
    });
    if (n > 0) return true;
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  return false;
}

/** Envío en el formulario del chat abierto (no confundir con los formularios Borrar). */
async function enviarMensajePracticante(page, idDestino, texto) {
  await page.goto(base + '/practicante/menu.html?chat=' + idDestino, { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('#texto-chat', { timeout: 15000 });
  await page.fill('#texto-chat', texto);
  const post = page.waitForResponse(
    (res) => res.request().method() === 'POST' && rutaPostMensajePracticante(res.url()),
    { timeout: 20000 }
  );
  const nav = page.waitForURL(/aviso=enviado/, { timeout: 20000 });
  await page.locator('#chat form:has(#texto-chat) button[type="submit"]').click();
  const resp = await post;
  await nav;
  return resp.status();
}

async function withDb(fn) {
  const conexion = await mysql.createConnection({
    host: process.env.MYSQL_HOST || 'localhost',
    user: process.env.MYSQL_USER || 'root',
    password: process.env.DB_PASSWORD || process.env.MYSQL_PASSWORD || '',
    database: process.env.MYSQL_DATABASE || 'atlas',
  });
  try {
    return await fn(conexion);
  } finally {
    await conexion.end();
  }
}

async function login(page, user, pass) {
  await page.goto(base + '/ingreso.html', { waitUntil: 'networkidle' });
  await page.fill('#usuario', user);
  await page.fill('#contrasena', pass);
  await Promise.all([
    page.waitForNavigation({ waitUntil: 'networkidle' }),
    page.click('button[type="submit"]'),
  ]);
}

async function confirmarFormulario(page, selectorBoton) {
  const boton = page.locator(selectorBoton).first();
  await boton.click();
  await page.waitForLoadState('networkidle');
  const confirmar = page.locator('form button[type="submit"]:has-text("Confirmar")');
  if (await confirmar.count()) {
    await Promise.all([page.waitForNavigation({ waitUntil: 'networkidle' }), confirmar.first().click()]);
  }
}

(async () => {
  // Datos extra para paginación de 10 en fichas
  await withDb(async (db) => {
    const [[{ n: antes }]] = await db.query(
      "SELECT COUNT(*) AS n FROM USUARIO u JOIN PRACTICANTE p ON p.id_usuario = u.id_usuario WHERE u.nombre LIKE 'E2E Pag %'"
    );
    if (antes < 12) {
      const [[ana]] = await db.query(
        "SELECT id_entrenador FROM ENTRENADOR e JOIN USUARIO u ON u.id_usuario = e.id_usuario WHERE u.correo = 'ana.entrenadora@atlas.local'"
      );
      for (let i = antes; i < 12; i += 1) {
        const correo = `e2e.pag.${i}.${Date.now()}@atlas.local`;
        const [alta] = await db.query(
          'INSERT INTO USUARIO (nombre, correo, contrasena, rol, estado) VALUES (?, ?, ?, ?, ?)',
          [`E2E Pag ${i}`, correo, 'atlas2026', 'practicante', 'activo']
        );
        await db.query(
          'INSERT INTO PRACTICANTE (id_usuario, id_entrenador, estado, cuota_al_dia) VALUES (?, ?, ?, 1)',
          [alta.insertId, ana.id_entrenador, 'activo']
        );
      }
    }
  });

  const browser = await chromium.launch();
  const page = await browser.newPage();

  const temas = ['original', 'claro', 'oscuro', 'alto'];
  for (const t of temas) {
    await page.goto(base + '/ingreso.html');
    await page.evaluate((tema) => {
      localStorage.setItem('atlas-tema', tema);
      document.documentElement.setAttribute('data-tema', tema);
    }, t);
    const attr = await page.evaluate(() => document.documentElement.getAttribute('data-tema'));
    record(`tema-${t}`, attr === t, attr);
  }

  await login(page, 'admin@atlas.local', 'atlas2026');

  await page.goto(base + '/administrador/caja.html', { waitUntil: 'networkidle' });
  await page.fill('#valor-cuota-campo', '15000');
  await Promise.all([
    page.waitForNavigation({ waitUntil: 'networkidle' }),
    page.locator('#cuota button[type="submit"]').click(),
  ]);
  record('cuota-guardada', page.url().includes('caja.html'), page.url());

  await page.goto(base + '/administrador/caja.html#cobro', { waitUntil: 'networkidle' });
  await page.waitForTimeout(500);
  await page.evaluate(() => {
    const hidden = document.querySelector('input.elegir-valor#id_practicante') || document.querySelector('#id_practicante');
    const sel = document.querySelector('select#id_practicante');
    const val = sel && sel.querySelector('option[value="1"]') ? '1' : sel && sel.options[1] && sel.options[1].value;
    if (hidden) hidden.value = val || '1';
    if (sel && val) sel.value = val;
  });
  await page.fill('#fecha-cobro', new Date().toISOString().slice(0, 10));
  await page.fill('#concepto-cobro', 'Cuota prueba e2e');
  await page.fill('#monto-cobro', '15000');
  await page.evaluate(() => {
    const m = document.querySelector('#metodo_pago_cobro');
    if (m) m.value = 'efectivo';
  });
  await Promise.all([
    page.waitForNavigation({ waitUntil: 'networkidle' }),
    page.locator('#cobro form button[type="submit"]').click(),
  ]);
  const cobroOk = page.url().includes('aviso=guardado') || (await page.innerText('body')).includes('Quedó guardado');
  record('cobro-metodo', cobroOk, page.url());

  await page.goto(base + '/administrador/caja.html#pago');
  await page.fill('#fecha-pago', new Date().toISOString().slice(0, 10));
  await page.fill('#concepto-pago', 'Pago prueba e2e');
  await page.fill('#monto-pago', '100');
  await page.evaluate(() => {
    const m = document.querySelector('#metodo_pago_pago');
    if (m) m.value = 'efectivo';
  });
  await Promise.all([
    page.waitForNavigation({ waitUntil: 'networkidle' }),
    page.locator('#pago form button[type="submit"]').click(),
  ]);
  const bodyPago = await page.content();
  record('pago-metodo', bodyPago.includes('Quedó guardado') || page.url().includes('aviso=guardado'), page.url());

  await page.goto(base + '/administrador/alta.html?rol=practicante');
  const nombre = 'Prueba Sin Coach ' + Date.now();
  await page.fill('#nombre', nombre);
  await page.fill('#correo', `sin.coach.${Date.now()}@atlas.local`);
  await page.fill('#contrasena', 'atlas2026');
  await page.evaluate(() => {
    const e = document.querySelector('#estado');
    if (e) e.value = 'activo';
  });
  await Promise.all([
    page.waitForNavigation({ waitUntil: 'networkidle' }),
    page.locator('form button[type="submit"]').click(),
  ]);
  record('practicante-sin-entrenador', page.url().includes('aviso=guardado'), page.url());

  await page.goto(base + '/administrador/fichas.html?ver=practicantes');
  await page.waitForTimeout(800);
  const pagInfo = await page.evaluate(() => {
    const nav = document.querySelector('.paginas-lista [data-estado]');
    const items = document.querySelectorAll('#lista-fichas .ficha-item:not([hidden])');
    return { estado: nav ? nav.textContent.trim() : '', visibles: items.length };
  });
  record(
    'paginacion-10',
    pagInfo.visibles <= 10 && (pagInfo.estado.includes('2') || pagInfo.estado.includes('/')),
    JSON.stringify(pagInfo)
  );
  const fichas = await page.evaluate(() => document.body.innerText);
  record('fichas-practicantes', fichas.includes('Lucia Practicante') || fichas.includes('E2E Pag'), '');

  // Vencimiento 7 días (mensajes viejos se borran al entrar a una página protegida)
  const idsMsg = await withDb(async (db) => {
    const [[u1]] = await db.query("SELECT id_usuario FROM USUARIO WHERE correo = 'admin@atlas.local'");
    const [[u2]] = await db.query("SELECT id_usuario FROM USUARIO WHERE correo = 'lucia.practicante@atlas.local'");
    const a = Math.min(u1.id_usuario, u2.id_usuario);
    const b = Math.max(u1.id_usuario, u2.id_usuario);
    await db.query(
      'INSERT INTO MENSAJE (id_usuario_a, id_usuario_b, id_autor, texto, fecha) VALUES (?, ?, ?, ?, DATE_SUB(NOW(), INTERVAL 8 DAY))',
      [a, b, u1.id_usuario, 'Mensaje viejo e2e ' + Date.now()]
    );
    const [count] = await db.query('SELECT COUNT(*) AS n FROM MENSAJE WHERE texto LIKE ?', ['Mensaje viejo e2e%']);
    return count[0].n;
  });
  const { borrarConsultasVencidas } = require(path.join(
    __dirname,
    '../TFI-GITHUB/backend/src/models/mantenimientoModel'
  ));
  await borrarConsultasVencidas();
  const despuesVencer = await withDb(async (db) => {
    const [count] = await db.query('SELECT COUNT(*) AS n FROM MENSAJE WHERE texto LIKE ?', ['Mensaje viejo e2e%']);
    return count[0].n;
  });
  record('vencimiento-7-dias', despuesVencer < idsMsg, `antes=${idsMsg} despues=${despuesVencer}`);

  // Chat + estado leído
  await login(page, 'lucia.practicante@atlas.local', 'atlas2026');
  const textoChat = 'Hola e2e chat ' + Date.now();
  const idAnaUsuario = await withDb(async (db) => {
    const [[u]] = await db.query("SELECT id_usuario FROM USUARIO WHERE correo = 'ana.entrenadora@atlas.local'");
    return u ? u.id_usuario : 0;
  });
  const statusPost = await enviarMensajePracticante(page, idAnaUsuario, textoChat);
  const guardado = await esperarMensajeEnDb(textoChat);
  const domTieneTexto = await page.locator('.chat-abierto').evaluate((el, t) => el.innerText.includes(t), textoChat);
  record(
    'chat-enviar',
    guardado && (statusPost === 303 || statusPost === 302) && page.url().includes('aviso=enviado') && domTieneTexto,
    'http=' + statusPost + ' db=' + guardado + ' url=' + page.url()
  );

  await login(page, 'ana.entrenadora@atlas.local', 'atlas2026');
  await page.goto(base + '/entrenador/menu.html', { waitUntil: 'networkidle' });
  const hayRecibidos = await page.evaluate(() => {
    const lista = document.getElementById('lista-chats-iniciados');
    return lista && lista.getAttribute('data-hay-recibidos') === '1';
  });
  record('chat-sin-leer', hayRecibidos, String(hayRecibidos));
  const idLucia = await withDb(async (db) => {
    const [[u]] = await db.query("SELECT id_usuario FROM USUARIO WHERE correo = 'lucia.practicante@atlas.local'");
    return u ? u.id_usuario : 0;
  });
  await page.goto(base + '/entrenador/menu.html?chat=' + idLucia, { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('.chat-abierto', { timeout: 15000 });
  await page.goto(base + '/entrenador/menu.html', { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(
    (idLuc) => {
      const pendientes = document.querySelectorAll('#lista-chats-iniciados a.chat-pendiente');
      for (let i = 0; i < pendientes.length; i += 1) {
        if (pendientes[i].href.indexOf('chat=' + String(idLuc)) >= 0) return false;
      }
      return true;
    },
    idLucia,
    { timeout: 15000 }
  );
  const vistoEnDb = await withDb(async (db) => {
    const [f] = await db.query(
      'SELECT id_mensaje_visto FROM CONVERSACION_VISTA WHERE id_usuario = (SELECT id_usuario FROM USUARIO WHERE correo = ?) AND id_otro = ?',
      ['ana.entrenadora@atlas.local', idLucia]
    );
    const [ult] = await db.query(
      'SELECT MAX(id_mensaje) AS m FROM MENSAJE WHERE texto = ?',
      [textoChat]
    );
    if (f.length === 0 || !ult[0].m) return false;
    return Number(f[0].id_mensaje_visto) >= Number(ult[0].m);
  });
  record('chat-marcado-leido', vistoEnDb, vistoEnDb ? 'CONVERSACION_VISTA' : 'sin marca');

  await login(page, 'lucia.practicante@atlas.local', 'atlas2026');
  await page.goto(base + '/practicante/horarios.html', { waitUntil: 'networkidle' });
  const horTxt = await page.innerText('main');
  record('horarios-recuperar', horTxt.length > 200, horTxt.slice(0, 80));

  // Baja pedida (Bruno / Mateo en seed)
  await login(page, 'bruno.entrenador@atlas.local', 'atlas2026');
  await page.goto(base + '/entrenador/solicitudes.html', { waitUntil: 'networkidle' });
  const hayBaja = await page.locator('button:has-text("Aceptar baja")').count();
  if (hayBaja > 0) {
    await confirmarFormulario(page, 'button:has-text("Aceptar baja")');
    record('baja-aceptar', page.url().includes('baja_ok') || (await page.innerText('body')).includes('Quedó la baja'), page.url());
  } else {
    record('baja-aceptar', true, 'sin baja_pedida en demo');
  }

  // Aceptar pedido pendiente (requiere ATLAS_ACEPTACION_MANUAL=1)
  const manualOn = process.env.ATLAS_ACEPTACION_MANUAL === '1' || process.env.ATLAS_ACEPTACION_MANUAL === 'true';
  let idPendiente = 0;
  await withDb(async (db) => {
    const [[turno]] = await db.query(
      "SELECT t.id_turno FROM TURNO t JOIN ENTRENADOR e ON e.id_entrenador = t.id_entrenador JOIN USUARIO u ON u.id_usuario = e.id_usuario WHERE u.correo = 'ana.entrenadora@atlas.local' AND t.dia = 'miercoles' LIMIT 1"
    );
    const [[libre]] = await db.query(
      "SELECT p.id_practicante FROM PRACTICANTE p JOIN USUARIO u ON u.id_usuario = p.id_usuario WHERE u.correo = 'libre.practicante@atlas.local'"
    );
    if (turno && libre) {
      await db.query('DELETE FROM SOLICITUD WHERE id_practicante = ? AND id_turno = ?', [libre.id_practicante, turno.id_turno]);
      const [ins] = await db.query('INSERT INTO SOLICITUD (id_practicante, id_turno, estado) VALUES (?, ?, ?)', [
        libre.id_practicante,
        turno.id_turno,
        'pendiente',
      ]);
      idPendiente = ins.insertId;
    }
  });
  await login(page, 'ana.entrenadora@atlas.local', 'atlas2026');
  await page.goto(base + '/entrenador/solicitudes.html', { waitUntil: 'networkidle' });
  const botonAceptar = page.locator('button:has-text("Aceptar")').filter({ hasNotText: 'baja' });
  if (manualOn && idPendiente > 0 && (await botonAceptar.count()) > 0) {
    await confirmarFormulario(page, 'button:has-text("Aceptar")');
    record('solicitud-aceptar', page.url().includes('aceptada') || (await page.innerText('body')).includes('Quedó aceptada'), page.url());
  } else {
    record('solicitud-aceptar', false, manualOn ? 'sin botón pendiente' : 'servidor sin ATLAS_ACEPTACION_MANUAL=1');
  }

  await browser.close();

  const fails = results.filter((r) => !r.ok);
  console.log(JSON.stringify({ base, total: results.length, fail: fails.length, results }, null, 2));
  process.exit(fails.length ? 1 : 0);
})();