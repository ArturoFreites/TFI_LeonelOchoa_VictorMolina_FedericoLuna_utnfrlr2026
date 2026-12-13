/* Eventos: chat, scroll, paginación, selects y pago simulado */
(function () {
  var V = window.Atlas && Atlas.TablasView;
  if (!V) return;
  V.etiquetarTablas();
// Mientras se escribe, pide las coincidencias y las muestra debajo.
(function () {
  var bloque = document.getElementById('chat');
  if (!bloque) return;
  var campo = document.getElementById('buscar-chat');
  var caja = document.getElementById('resultado-buscar');
  if (!campo || !caja) return;

  var espera = 0;
  var pedido = 0;

  function pintarResultado(personas) {
    if (!personas || personas.length === 0) {
      caja.innerHTML = '<p>No hay nadie con ese nombre.</p>';
      return;
    }
    var html = '<nav class="chats chats-iniciar" aria-label="Resultado de la búsqueda">';
    for (var i = 0; i < personas.length; i += 1) {
      var fila = personas[i];
      html +=
        '<a href="' + V.enlaceChat(bloque, fila.id_usuario) + '">' +
        '<span>' + V.escaparTexto(fila.nombre) + '</span>' +
        '<span class="iniciar-chat">Abrir</span></a>';
    }
    html += '</nav>';
    caja.innerHTML = html;
  }

  function filtrar() {
    var texto = campo.value.trim();
    pedido += 1;
    var este = pedido;
    if (texto === '') {
      caja.innerHTML = '';
      return;
    }
    Atlas.ChatService.buscar(texto).then(function (data) {
        if (este !== pedido) return;
        pintarResultado(data.personas || []);
      })
      .catch(function () {
        if (este !== pedido) return;
        caja.innerHTML = '<p>No se pudo buscar.</p>';
      });
  }

  campo.addEventListener('input', function () {
    window.clearTimeout(espera);
    espera = window.setTimeout(filtrar, 180);
  });

  var form = bloque.querySelector('.buscar-chat');
  if (form) {
    form.addEventListener('submit', function (evento) {
      evento.preventDefault();
      window.clearTimeout(espera);
      filtrar();
    });
  }
})();
// Si hay búsqueda, un chat abierto o un mensaje recibido sin abrir, baja hasta el chat.
(function () {
  var bloque = document.getElementById('chat');
  if (!bloque) return;
  var lista = document.getElementById('lista-chats-iniciados');
  if (
    location.hash === '#chat' ||
    bloque.querySelector('.chat-abierto') ||
    bloque.querySelector('.chats-iniciar') ||
    (lista && lista.getAttribute('data-hay-recibidos') === '1')
  ) {
    bloque.scrollIntoView({ block: 'start' });
  }
})();

// Si hay que confirmar o denegar un quitar, baja hasta esa decisión.
(function () {
  var bloque = document.getElementById('confirmar-sacar');
  if (!bloque) return;
  if (location.hash === '#confirmar-sacar' || bloque.innerHTML.trim() !== '') {
    bloque.scrollIntoView({ block: 'center' });
  }
})();
V.paginarLista({ idLista: 'lista-fichas', idBuscar: 'buscar-ficha', selector: ':scope > .ficha-item' });
V.paginarLista({ idLista: 'lista-entrenadores-fichas', selector: ':scope > .ficha-item' });
V.paginarLista({ idLista: 'lista-deben', selector: ':scope > tr' });
V.paginarLista({ idLista: 'lista-deben-entrenador', selector: ':scope > tr' });
V.paginarLista({ idLista: 'lista-clases-hoy', selector: ':scope > tr' });
V.paginarLista({ idLista: 'lista-horarios-hoy', selector: ':scope > tr' });
V.paginarLista({ idLista: 'lista-horarios-semana', selector: ':scope > tr' });
// Las pendientes vienen primero; se muestran de a 5 para no llenar la pantalla.
V.paginarLista({ idLista: 'lista-chats-iniciados', selector: ':scope > .chat-item', porPagina: 5 });
  V.reemplazarSelects();
document.addEventListener('submit', function (evento) {
  var form = evento.target;
  if (!form || !form.querySelectorAll) return;
  var campos = form.querySelectorAll('input.elegir-valor');
  for (var i = 0; i < campos.length; i += 1) {
    if (campos[i].disabled || !campos[i].required) continue;
    if (campos[i].value !== '') continue;
    evento.preventDefault();
    var caja = campos[i].parentNode;
    var boton = caja ? caja.querySelector('.elegir-boton, .elegir-tarjeta, input[type="search"]') : null;
    if (boton && boton.focus) boton.focus();
    return;
  }

  var metodoCampo = form.querySelector('input[name="metodo_pago"]');
  if (!metodoCampo) return;
  if (form.getAttribute('data-pago-listo') === '1') return;
  if (form.getAttribute('data-pago-enviando') === '1') {
    evento.preventDefault();
    return;
  }
  if (!V.metodoConSimulacion(metodoCampo.value)) return;
  if (typeof form.checkValidity === 'function' && !form.checkValidity()) return;

  evento.preventDefault();
  form.setAttribute('data-pago-enviando', '1');
  var guardar = form.querySelector('button[type="submit"]');
  if (guardar) guardar.disabled = true;
  V.mostrarSimulacion(metodoCampo.value, function () {
    if (form.getAttribute('data-pago-listo') === '1') return;
    form.setAttribute('data-pago-listo', '1');
    form.submit();
  });
}, true);
})();
