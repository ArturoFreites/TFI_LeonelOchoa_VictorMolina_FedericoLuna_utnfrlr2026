/**
 * Pruebas rápidas de humo sobre el servidor MVC (login por API y páginas principales).
 */
const base = process.env.BASE_URL || 'http://localhost:3000';

async function login(usuario, contrasena) {
  const res = await fetch(base + '/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ usuario, contrasena }),
    redirect: 'manual',
  });
  const cookie = res.headers.get('set-cookie');
  const body = await res.json().catch(() => ({}));
  return { ok: res.ok, status: res.status, cookie, body };
}

async function get(path, cookie) {
  const res = await fetch(base + path, {
    headers: cookie ? { Cookie: cookie.split(';')[0] } : {},
  });
  const text = await res.text();
  return { status: res.status, len: text.length, hasMain: text.includes('<main') };
}

(async () => {
  const results = [];
  for (const [rol, usuario] of [
    ['admin', 'admin@atlas.local'],
    ['entrenador', 'entrenador001@atlas.local'],
    ['practicante', 'practicante001@atlas.local'],
  ]) {
    const L = await login(usuario, 'atlas2026');
    results.push({ flow: `login-${rol}`, ok: L.ok, status: L.status });
    if (!L.cookie) continue;
    const cookie = L.cookie;
    const pages =
      rol === 'admin'
        ? ['/administrador/menu.html', '/administrador/caja.html', '/administrador/fichas.html', '/administrador/alta.html']
        : rol === 'entrenador'
          ? ['/entrenador/menu.html', '/entrenador/agenda.html', '/entrenador/solicitudes.html']
          : ['/practicante/menu.html', '/practicante/horarios.html', '/practicante/rutina.html'];
    for (const p of pages) {
      const g = await get(p, cookie);
      results.push({ flow: `get-${rol}${p}`, status: g.status, ok: g.status === 200 });
    }
    const cobro = await fetch(base + '/api/movimientos/cobro', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: cookie.split(';')[0],
      },
      body: JSON.stringify({
        id_practicante: 1,
        fecha: new Date().toISOString().slice(0, 10),
        concepto: 'Cuota mes (smoke)',
        monto: 5000,
        metodo_pago: 'efectivo',
      }),
    }).then((r) => ({ status: r.status, ok: r.ok }));
    if (rol === 'admin') results.push({ flow: 'cobro-metodo-pago', ...cobro });
    const pago = await fetch(base + '/api/movimientos/pago', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: cookie.split(';')[0],
      },
      body: JSON.stringify({
        fecha: new Date().toISOString().slice(0, 10),
        concepto: 'Gasto smoke',
        monto: 100,
        metodo_pago: 'efectivo',
      }),
    }).then((r) => ({ status: r.status, ok: r.ok }));
    if (rol === 'admin') results.push({ flow: 'pago-metodo-pago', ...pago });
  }
  const fail = results.filter((r) => r.ok === false);
  console.log(JSON.stringify({ base, total: results.length, fail: fail.length, results }, null, 2));
  process.exit(fail.length ? 1 : 0);
})();