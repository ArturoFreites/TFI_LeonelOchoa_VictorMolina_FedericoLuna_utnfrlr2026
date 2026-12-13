/**
 * Compara MVC (:3000) vs aa8d4f4 SSR (:3001) — mismas semillas preparar-datos-prueba.
 */
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const baseUrl = process.env.MVC_URL || 'http://localhost:3000';
const refUrl = process.env.REF_URL || 'http://localhost:3001';
const outDir = path.join(__dirname, '..', 'verificacion-paridad');

const ROLES = {
  administrador: {
    user: 'admin@atlas.local',
    pass: 'atlas2026',
    pages: [
      '/ingreso.html',
      '/administrador/menu.html',
      '/administrador/alta.html',
      '/administrador/caja.html',
      '/administrador/fichas.html',
    ],
  },
  entrenador: {
    user: 'ana.entrenadora@atlas.local',
    pass: 'atlas2026',
    pages: [
      '/entrenador/menu.html',
      '/entrenador/ejercicios.html',
      '/entrenador/rutina.html',
      '/entrenador/asignacion.html',
      '/entrenador/agenda.html',
      '/entrenador/solicitudes.html',
    ],
  },
  practicante: {
    user: 'lucia.practicante@atlas.local',
    pass: 'atlas2026',
    pages: [
      '/practicante/menu.html',
      '/practicante/horarios.html',
      '/practicante/rutina.html',
      '/practicante/consulta.html',
    ],
  },
};

function visibleText(html) {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<style[\s\S]*?<\/style>/gi, '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

async function loginLegacy(page, base, cred) {
  await page.goto(base + '/ingreso.html', { waitUntil: 'networkidle' });
  await page.fill('#usuario', cred.user);
  await page.fill('#contrasena', cred.pass);
  await Promise.all([
    page.waitForNavigation({ waitUntil: 'networkidle', timeout: 20000 }),
    page.click('button[type="submit"]'),
  ]);
}

async function loginMvc(page, base, cred) {
  await page.goto(base + '/ingreso.html', { waitUntil: 'networkidle' });
  await page.fill('#usuario', cred.user);
  await page.fill('#contrasena', cred.pass);
  await Promise.all([
    page.waitForURL(/menu\.html/, { timeout: 20000 }),
    page.click('button[type="submit"]'),
  ]);
}

function pixelDiffPercent(bufA, bufB) {
  if (bufA.length !== bufB.length) return { pct: null, note: `buffer ${bufA.length} vs ${bufB.length}` };
  let diff = 0;
  for (let i = 0; i < bufA.length; i++) {
    if (bufA[i] !== bufB[i]) diff++;
  }
  return { pct: ((diff / bufA.length) * 100).toFixed(4), note: null };
}

async function compareRoute(browser, route, cred, roleKey, loginFn) {
  const ctxA = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const ctxB = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const pageA = await ctxA.newPage();
  const pageB = await ctxB.newPage();

  if (route.includes('ingreso')) {
    await pageA.goto(baseUrl + route, { waitUntil: 'networkidle' });
    await pageB.goto(refUrl + route, { waitUntil: 'networkidle' });
  } else {
    await loginLegacy(pageA, baseUrl, cred);
    await loginLegacy(pageB, refUrl, cred);
    await pageA.goto(baseUrl + route, { waitUntil: 'networkidle' });
    await pageB.goto(refUrl + route, { waitUntil: 'networkidle' });
  }
  await pageA.waitForTimeout(2500);
  await pageB.waitForTimeout(2500);

  const shotA = await pageA.screenshot({ fullPage: true });
  const shotB = await pageB.screenshot({ fullPage: true });
  const diff = pixelDiffPercent(shotA, shotB);

  const textA = visibleText(await pageA.content());
  const textB = visibleText(await pageB.content());

  const slug = route.replace(/\//g, '_').replace(/\.html$/, '');
  fs.mkdirSync(path.join(outDir, 'mvc'), { recursive: true });
  fs.mkdirSync(path.join(outDir, 'ref'), { recursive: true });
  fs.writeFileSync(path.join(outDir, 'mvc', slug + '.png'), shotA);
  fs.writeFileSync(path.join(outDir, 'ref', slug + '.png'), shotB);

  await ctxA.close();
  await ctxB.close();

  return {
    route,
    role: roleKey,
    pixelDiffPct: diff.pct,
    pixelNote: diff.note,
    textMatch: textA === textB,
    textLenMvc: textA.length,
    textLenRef: textB.length,
  };
}

(async () => {
  fs.mkdirSync(outDir, { recursive: true });
  const browser = await chromium.launch();
  const results = [];

  {
    const ctxA = await browser.newContext({ viewport: { width: 1280, height: 900 } });
    const ctxB = await browser.newContext({ viewport: { width: 1280, height: 900 } });
    const pageA = await ctxA.newPage();
    const pageB = await ctxB.newPage();
    await pageA.goto(baseUrl + '/ingreso.html', { waitUntil: 'networkidle' });
    await pageB.goto(refUrl + '/ingreso.html', { waitUntil: 'networkidle' });
    await pageA.waitForTimeout(1000);
    await pageB.waitForTimeout(1000);
    const shotA = await pageA.screenshot({ fullPage: true });
    const shotB = await pageB.screenshot({ fullPage: true });
    const diff = pixelDiffPercent(shotA, shotB);
    const textA = visibleText(await pageA.content());
    const textB = visibleText(await pageB.content());
    results.push({
      route: '/ingreso.html',
      role: 'login',
      pixelDiffPct: diff.pct,
      pixelNote: diff.note,
      textMatch: textA === textB,
      textLenMvc: textA.length,
      textLenRef: textB.length,
    });
    await ctxA.close();
    await ctxB.close();
  }

  for (const [roleKey, cfg] of Object.entries(ROLES)) {
    const loginMvcFn = loginMvc;
    const loginRefFn = roleKey === 'administrador' ? loginLegacy : loginLegacy;
    for (const route of cfg.pages) {
      if (route === '/ingreso.html') continue;
      results.push(await compareRoute(browser, route, cfg, roleKey, loginLegacy));
    }
  }

  await browser.close();
  const report = { baseUrl, refUrl, at: new Date().toISOString(), results };
  fs.writeFileSync(path.join(outDir, 'report.json'), JSON.stringify(report, null, 2));
  console.log(JSON.stringify(report, null, 2));
})();