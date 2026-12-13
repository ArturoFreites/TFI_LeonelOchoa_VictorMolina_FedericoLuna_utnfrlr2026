const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const base = process.env.BASE_URL || 'http://localhost:3000';
const out = path.join(__dirname, '..', 'verificacion-screenshots', 'mvc');

const PAGES = [
  { cred: { user: 'admin@atlas.local', pass: 'atlas2026' }, routes: ['/ingreso.html', '/administrador/menu.html', '/administrador/caja.html', '/administrador/alta.html', '/administrador/fichas.html'] },
  { cred: { user: 'entrenador001@atlas.local', pass: 'atlas2026' }, routes: ['/entrenador/menu.html', '/entrenador/ejercicios.html', '/entrenador/rutina.html', '/entrenador/agenda.html', '/entrenador/solicitudes.html', '/entrenador/asignacion.html'] },
  { cred: { user: 'practicante001@atlas.local', pass: 'atlas2026' }, routes: ['/practicante/menu.html', '/practicante/horarios.html', '/practicante/rutina.html', '/practicante/consulta.html'] },
];

function visibleText(html) {
  return html.replace(/<script[\s\S]*?<\/script>/gi, '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
}

(async () => {
  fs.mkdirSync(out, { recursive: true });
  const browser = await chromium.launch();
  const report = [];

  for (const group of PAGES) {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
    const page = await ctx.newPage();
    await page.goto(base + '/ingreso.html', { waitUntil: 'networkidle' });
    await page.fill('#usuario', group.cred.user);
    await page.fill('#contrasena', group.cred.pass);
    await Promise.all([page.waitForURL(/menu\.html/, { timeout: 15000 }), page.click('button[type="submit"]')]);
    await page.waitForTimeout(2000);

    for (const route of group.routes.slice(1)) {
      await page.goto(base + route, { waitUntil: 'networkidle' });
      await page.waitForTimeout(2000);
      const name = route.replace(/\//g, '_').replace(/\.html$/, '') + '.png';
      await page.screenshot({ path: path.join(out, name), fullPage: true });
      const text = visibleText(await page.content());
      report.push({ route, screenshot: name, textChars: text.length, sample: text.slice(0, 120) });
    }
    await ctx.close();
  }

  const loginPage = await browser.newPage();
  await loginPage.goto(base + '/ingreso.html', { waitUntil: 'networkidle' });
  await loginPage.screenshot({ path: path.join(out, 'ingreso.png'), fullPage: true });
  await loginPage.close();
  await browser.close();

  fs.writeFileSync(path.join(out, 'report.json'), JSON.stringify(report, null, 2));
  console.log(JSON.stringify({ base, pages: report.length + 1, out }, null, 2));
})();