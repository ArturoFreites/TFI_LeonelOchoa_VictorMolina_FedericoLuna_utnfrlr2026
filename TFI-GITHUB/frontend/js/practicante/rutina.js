(async function () {
  const listo = await window.app.init('practicante');
  if (!listo) return;
  const usuario = window.app.getUsuarioActual();
  if (!usuario || !usuario.id_practicante) return;
  const data = await window.api.get('/api/rutinas/practicante/' + usuario.id_practicante);
  const rutinas = data.rutinas || [];
  if (rutinas.length === 0) return;

  const esc = window.api.escapeHtml;
  let contenido = '';
  for (const rutina of rutinas) {
    const ejercicios = rutina.ejercicios || [];
    let filas = '';
    for (const ejercicio of ejercicios) {
      filas +=
        '<tr><td>' + ejercicio.orden + '</td><td>' + esc(ejercicio.nombre) + '</td><td>' +
        ejercicio.series + '</td><td>' + ejercicio.repeticiones + '</td></tr>';
    }
    if (ejercicios.length === 0) filas = '<tr><td colspan="4">No hay ejercicios en esta rutina.</td></tr>';
    contenido +=
      '<section><h2>' + esc(rutina.nombre) + '</h2><table><thead><tr>' +
      '<th>Orden</th><th>Ejercicio</th><th>Series</th><th>Repeticiones</th></tr></thead><tbody>' +
      filas + '</tbody></table></section>';
  }
  const vacio = document.getElementById('sin-rutina');
  if (vacio) vacio.outerHTML = contenido;
})();
