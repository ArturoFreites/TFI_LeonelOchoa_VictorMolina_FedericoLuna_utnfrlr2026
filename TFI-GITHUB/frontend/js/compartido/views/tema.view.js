/* Selector de tema en el encabezado */
window.Atlas = window.Atlas || {};
Atlas.TemaView = {
  armarSelector: function (temaActual, alCambiar) {
    if (document.getElementById('atlas-tema-caja')) return;
    var S = Atlas.TemaService;
    var caja = document.createElement('div');
    caja.id = 'atlas-tema-caja';
    caja.className = 'tema-caja';
    var label = document.createElement('label');
    label.setAttribute('for', 'atlas-tema');
    label.textContent = 'Tema';
    var select = document.createElement('select');
    select.id = 'atlas-tema';
    select.setAttribute('aria-label', 'Tema de color');
    for (var i = 0; i < S.temas.length; i += 1) {
      var op = document.createElement('option');
      op.value = S.temas[i];
      op.textContent = S.nombres[S.temas[i]];
      select.appendChild(op);
    }
    select.value = temaActual;
    select.addEventListener('change', function () {
      alCambiar(select.value);
    });
    caja.appendChild(label);
    caja.appendChild(select);

    var header = document.querySelector('header');
    if (header) {
      var salir = header.querySelector('a[href="/salir"]');
      if (salir) {
        var grupo = document.createElement('div');
        grupo.className = 'tema-salida';
        header.insertBefore(grupo, salir);
        grupo.appendChild(caja);
        grupo.appendChild(salir);
        salir.setAttribute('aria-label', 'Salir');
      } else {
        header.appendChild(caja);
      }
    } else {
      document.body.appendChild(caja);
    }
  }
};