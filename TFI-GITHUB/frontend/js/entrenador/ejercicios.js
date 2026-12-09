(async function () {
  await window.app.init('entrenador');

  const form = document.querySelector('form');
  const tbody = document.getElementById('lista-ejercicios');
  const aviso = document.getElementById('aviso');

  async function cargarEjercicios() {
    const data = await window.api.get('/api/ejercicios');
    const lista = data.ejercicios || [];
    if (lista.length === 0) {
      tbody.innerHTML = '<tr><td colspan="2">No hay ejercicios de este entrenador.</td></tr>';
      return;
    }
    let filas = '';
    for (const fila of lista) {
      filas += '<tr><td>' + window.api.escapeHtml(fila.nombre) + '</td><td>' + window.api.escapeHtml(fila.detalle) + '</td></tr>';
    }
    tbody.innerHTML = filas;
  }

  await cargarEjercicios();

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(form));
    try {
      await window.api.post('/api/ejercicios', data);
      aviso.textContent = 'Quedó guardado.';
      form.reset();
      await cargarEjercicios();
    } catch (error) {
      aviso.textContent = error.message;
    }
  });
})();
