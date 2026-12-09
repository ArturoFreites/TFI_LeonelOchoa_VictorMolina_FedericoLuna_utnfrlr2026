(async function () {
  const listo = await window.app.init('entrenador');
  if (!listo) return;
  const usuario = window.app.getUsuarioActual();
  const esc = window.api.escapeHtml;
  const params = new URLSearchParams(window.location.search);
  const avisos = { sacada: 'Quedó sacada.' };
  const aviso = document.getElementById('aviso');
  if (avisos[params.get('aviso')]) aviso.textContent = avisos[params.get('aviso')];

  const dataRutinas = await window.api.get('/api/rutinas');
  const selectRutina = document.getElementById('id_rutina');
  let opciones = '<option value="">Elegir rutina</option>';
  for (const fila of dataRutinas.rutinas || []) {
    opciones += '<option value="' + fila.id_rutina + '">' + esc(fila.nombre) + '</option>';
  }
  selectRutina.innerHTML = opciones;

  const dataPracticantes = await window.api.get('/api/practicantes');
  const selectPracticante = document.getElementById('id_practicante');
  const mios = (dataPracticantes.practicantes || [])
    .filter((fila) => Number(fila.id_entrenador) === Number(usuario.id_entrenador))
    .sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
  let opcionesPracticante = '<option value="">Elegir practicante</option>';
  for (const fila of mios) {
    opcionesPracticante += '<option value="' + fila.id_practicante + '">' + esc(fila.nombre) + '</option>';
  }
  selectPracticante.innerHTML = opcionesPracticante;

  const data = await window.api.get('/api/rutinas/asignaciones');
  const asignaciones = data.asignaciones || [];
  const tbody = document.getElementById('lista-asignacion');
  if (asignaciones.length === 0) {
    tbody.innerHTML = '<tr><td colspan="3">No hay practicantes en las rutinas.</td></tr>';
    return;
  }
  const confirmar = Number(params.get('sacar'));
  let filas = '';
  for (const fila of asignaciones) {
    let accion = '';
    if (confirmar === fila.id_asignacion) {
      accion =
        '<div class="confirmar-accion" id="confirmar-sacar">' +
        '<form class="form-sacar" data-id="' + fila.id_asignacion + '">' +
        '<p>¿Quitás ' + esc(fila.nombre_rutina) + ' de ' + esc(fila.nombre_practicante) + '?</p>' +
        '<button type="submit">Confirmar</button></form>' +
        '<form method="get" action="/entrenador/asignacion.html"><button type="submit">Volver</button></form></div>';
    } else {
      accion =
        '<form method="get" action="/entrenador/asignacion.html">' +
        '<input type="hidden" name="sacar" value="' + fila.id_asignacion + '">' +
        '<button type="submit">Quitar</button></form>';
    }
    filas += '<tr><td>' + esc(fila.nombre_practicante) + '</td><td>' + esc(fila.nombre_rutina) + '</td><td>' + accion + '</td></tr>';
  }
  tbody.innerHTML = filas;
  const formSacar = tbody.querySelector('.form-sacar');
  if (formSacar) {
    formSacar.addEventListener('submit', async (e) => {
      e.preventDefault();
      await window.api.post('/api/rutinas/asignaciones/quitar', { id_asignacion: Number(formSacar.dataset.id) });
      window.location.href = 'asignacion.html?aviso=sacada';
    });
  }
})();
