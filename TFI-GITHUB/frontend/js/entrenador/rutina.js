(async function () {
  await window.app.init('entrenador');
  const esc = window.api.escapeHtml;
  const params = new URLSearchParams(window.location.search);
  const avisos = {
    creada: 'Quedó guardada.',
    agregado: 'Quedó agregado.',
    movido: 'Quedó movido.',
    eliminado: 'Quedó afuera.',
    primero: 'Ya está primero.',
    ultimo: 'Ya está último.',
  };
  const aviso = document.getElementById('aviso');
  if (avisos[params.get('aviso')]) aviso.textContent = avisos[params.get('aviso')];

  const selectRutina = document.getElementById('id_rutina');
  const selectEjercicio = document.getElementById('id_ejercicio');
  const lista = document.getElementById('lista-rutinas');

  const dataRutinas = await window.api.get('/api/rutinas');
  const rutinas = dataRutinas.rutinas || [];
  let opciones = '<option value="">Elegir rutina</option>';
  for (const fila of rutinas) {
    opciones += '<option value="' + fila.id_rutina + '">' + esc(fila.nombre) + '</option>';
  }
  selectRutina.innerHTML = opciones;

  const dataEjercicios = await window.api.get('/api/ejercicios?comunes=1');
  let opcionesEjercicio = '<option value="">Elegir ejercicio</option>';
  for (const fila of dataEjercicios.ejercicios || []) {
    opcionesEjercicio += '<option value="' + fila.id_ejercicio + '">' + esc(fila.nombre) + '</option>';
  }
  selectEjercicio.innerHTML = opcionesEjercicio;

  if (rutinas.length === 0) {
    lista.innerHTML = '<p>No hay rutinas creadas.</p>';
  } else {
    let html = '';
    for (const rutina of rutinas) {
      const detalle = await window.api.get('/api/rutinas/' + rutina.id_rutina);
      const ejercicios = detalle.ejercicios || [];
      let filas = '';
      for (const fila of ejercicios) {
        const oculto =
          '<input type="hidden" name="id_rutina" value="' + rutina.id_rutina + '">' +
          '<input type="hidden" name="id_ejercicio" value="' + fila.id_ejercicio + '">';
        filas +=
          '<tr><td>' + fila.orden + '</td><td>' + esc(fila.nombre) + '</td><td>' + fila.series + '</td><td>' + fila.repeticiones + '</td><td>' +
          '<form method="post" action="/entrenador/rutina/ejercicio/subir">' + oculto + '<button type="submit">Subir</button></form>' +
          '<form method="post" action="/entrenador/rutina/ejercicio/bajar">' + oculto + '<button type="submit">Bajar</button></form>' +
          '<form method="post" action="/entrenador/rutina/ejercicio/sacar">' + oculto + '<button type="submit">Quitar</button></form>' +
          '</td></tr>';
      }
      if (ejercicios.length === 0) filas = '<tr><td colspan="5">No hay ejercicios en esta rutina.</td></tr>';
      html +=
        '<section style="margin-top: 32px;"><h2>' + esc(rutina.nombre) + '</h2><table><thead><tr>' +
        '<th>Orden</th><th>Ejercicio</th><th>Series</th><th>Repeticiones</th><th>Mover o quitar</th>' +
        '</tr></thead><tbody>' + filas + '</tbody></table></section>';
    }
    lista.innerHTML = html;
  }
  window.app.activarAtlasTablas();
})();
