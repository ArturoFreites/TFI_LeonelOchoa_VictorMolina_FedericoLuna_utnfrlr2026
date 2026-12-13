/* Búsqueda de personas para el chat */
window.Atlas = window.Atlas || {};
Atlas.ChatService = {
  buscar: function (texto) {
    return fetch('/conversacion/buscar?q=' + encodeURIComponent(texto), {
      credentials: 'same-origin',
      headers: { Accept: 'application/json' }
    }).then(function (res) {
      if (!res.ok) throw new Error('buscar');
      return res.json();
    });
  }
};
