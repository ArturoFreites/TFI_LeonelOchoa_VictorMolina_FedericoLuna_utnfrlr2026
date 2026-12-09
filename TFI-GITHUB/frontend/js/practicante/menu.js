/**
 * Inicio del practicante, con el mismo armado que el original.
 */
(async function () {
  const iniciado = await window.app.init('practicante');
  if (!iniciado) return;

  const urlParams = new URLSearchParams(window.location.search);
  const chatParam = Number(urlParams.get('chat')) || 0;
  const buscarParam = urlParams.get('buscar') || '';
  const avisoParam = urlParams.get('aviso');
  const avisos = {
    enviada: 'El mensaje quedó guardado.',
    invalida: 'El mensaje debe contener entre 1 y 255 caracteres.',
    sin_entrenador: 'No se encontró un entrenador asignado.',
    borrada: 'Quedó borrado.',
    ajena: 'Ese chat no está.',
    enviado: 'El mensaje quedó guardado.',
    vacio: 'Falta el mensaje.'
  };

  const tablero = document.getElementById('tablero');
  if (!tablero) return;
  const esc = window.api.escapeHtml;

  try {
    const data = await window.api.get('/api/tablero/practicante');
    if (data.error) {
      tablero.innerHTML = '<h1>Inicio</h1><p>' + esc(data.error) + '</p>';
      return;
    }

    const persona = data.persona;
    const hoy = data.hoy || [];
    const turnos = data.turnos || [];
    let filasHoy = '';
    if (hoy.length === 0) filasHoy = '<tr><td colspan="3">Hoy no tenés un turno aceptado.</td></tr>';
    else {
      for (const fila of hoy) {
        filasHoy += '<tr><td>' + esc(fila.hora) + '</td><td>' + esc(fila.tipo) + '</td><td>' + esc(fila.entrenador) + '</td></tr>';
      }
    }
    let filasSemana = '';
    if (turnos.length === 0) filasSemana = '<tr><td colspan="5">No hay turnos aceptados.</td></tr>';
    else {
      for (const fila of turnos) {
        filasSemana += '<tr><td>' + esc(fila.dia) + '</td><td>' + esc(fila.hora) + '</td><td>' + esc(fila.tipo) + '</td><td>' +
          esc(fila.entrenador) + '</td><td>' + (fila.dia === data.dia ? 'Hoy' : '') + '</td></tr>';
      }
    }

    const debe = persona.cuota_al_dia ? 0 : persona.adeudado;
    const aviso = avisos[avisoParam] || '';
    tablero.innerHTML =
      '<h1>Inicio</h1>' +
      '<div class="cifras">' +
      '<div class="cifra"><strong>' + window.app.formatearPesos(debe) + '</strong><span>Debe</span></div>' +
      '<div class="cifra"><strong>' + hoy.length + '</strong><span>clases hoy</span></div>' +
      '<div class="cifra"><strong>' + turnos.length + '</strong><span>turnos aceptados</span></div>' +
      '<div class="cifra"><strong>' + (data.ejercicios || 0) + '</strong><span>ejercicios de la rutina</span></div>' +
      '</div>' +
      '<p>Entrenador: ' + esc(persona.entrenador) + '.</p>' +
      '<p id="aviso">' + esc(aviso) + '</p>' +
      '<h2>Hoy</h2>' +
      '<table><thead><tr><th>Hora</th><th>Tipo</th><th>Entrenador</th></tr></thead><tbody id="lista-horarios-hoy">' + filasHoy + '</tbody></table>' +
      '<h2>Semana</h2>' +
      '<table><thead><tr><th>Día</th><th>Hora</th><th>Tipo</th><th>Entrenador</th><th>Hoy</th></tr></thead><tbody id="lista-horarios-semana">' + filasSemana + '</tbody></table>' +
      '<h2>Rutina asignada</h2>' +
      '<p>No hay una rutina asignada.</p>' +
      '<h2>Esta semana</h2>' +
      '<p>Esta semana no hay ejercicios anotados.</p>' +
      '<div id="conversaciones"></div>';

    await renderizarChat(chatParam, buscarParam, [{
      id_usuario: persona.id_entrenador_usuario,
      nombre: persona.entrenador
    }]);
  } catch (error) {
    tablero.innerHTML = '<h1>Inicio</h1><p>No se pudo leer la base.</p>';
  }

  async function renderizarChat(chatAbierto, buscar, sugeridos) {
    const container = document.getElementById('conversaciones');
    if (!container) return;
    let html = '<section id="chat" data-ruta-menu="/practicante/menu.html" data-param-chat="chat"><h2>Chat</h2>';
    html += '<form class="buscar-chat" method="get" action="/practicante/menu.html#chat" autocomplete="off">' +
      '<p><label for="buscar-chat">Buscar por nombre</label>' +
      '<input id="buscar-chat" name="buscar" type="search" maxlength="120" value="' + esc(buscar) + '" autocomplete="off"></p></form>' +
      '<div id="resultado-buscar"></div>';

    const data = await window.api.get('/api/mensajes');
    const iniciados = (data.conversaciones || []).map((c) => ({
      id_usuario: c.id_otro_usuario,
      nombre: c.nombre_otro_usuario
    }));
    const listaChats = [];
    for (const fila of sugeridos.concat(iniciados)) {
      const id = Number(fila.id_usuario);
      if (!id || listaChats.some((item) => item.id_usuario === id)) continue;
      listaChats.push({ id_usuario: id, nombre: fila.nombre });
    }
    listaChats.sort((a, b) => String(a.nombre).localeCompare(String(b.nombre), 'es', { sensitivity: 'base' }));
    html += '<h3 class="chats-titulo">Chats iniciados</h3>';
    if (listaChats.length === 0) html += '<p>Todavía no hay chats iniciados.</p>';
    else {
      html += '<nav class="chats chats-lista" id="lista-chats-iniciados" aria-label="Chats iniciados">';
      for (const fila of listaChats) {
        const actual = fila.id_usuario === chatAbierto ? ' aria-current="page"' : '';
        html += '<a class="chat-item" href="?chat=' + fila.id_usuario + '#chat"' + actual +
          ' data-nombre="' + esc(String(fila.nombre).toLowerCase()) + '">' + esc(fila.nombre) + '</a>';
      }
      html += '</nav>';
    }
    html += '</section>';
    container.innerHTML = html;
    window.app.activarAtlasTablas();
  }
})();
