// Elige el tema de color y lo guarda en el navegador hasta que se cambie.
(function () {
  var S = window.Atlas && Atlas.TemaService;
  var V = window.Atlas && Atlas.TemaView;
  if (!S || !V) return;

  function aplicar(tema) {
    tema = S.guardar(tema);
    document.documentElement.setAttribute('data-tema', tema);
    var select = document.getElementById('atlas-tema');
    if (select && select.value !== tema) select.value = tema;
  }

  aplicar(S.leer());
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () {
      V.armarSelector(S.leer(), aplicar);
    });
  } else {
    V.armarSelector(S.leer(), aplicar);
  }
})();