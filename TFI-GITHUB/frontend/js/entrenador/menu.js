/**
 * Inicio del entrenador, con el mismo armado que el original.
 */
(async function () {
  const iniciado = await window.app.init('entrenador');
  if (!iniciado) return;

  const urlParams = new URLSearchParams(window.location.search);
  const chatParam = Number(urlParams.get('chat')) || Number(urlParams.get('con')) || 0;
  const buscarParam = urlParams.get('buscar') || '';
  const avisoParam = urlParams.get('aviso');
  const avisos = {
    guardada: 'El mensaje quedó guardado.',
    falta: 'Falta el mensaje.',
    ajena: 'Ese chat no está.',
    borrada: 'El mensaje quedó borrado.',
    enviado: 'El mensaje quedó guardado.',
    vacio: 'Falta el mensaje.',
    ajeno: 'Ese chat no está.',
    quitado: 'El mensaje quedó borrado.'
  };

  const tablero = document.getElementById('tablero');
  if (!tablero) return;

  try {
    const data = await window.api.get('/api/tablero/entrenador');
    if (data.error) {
      tablero.innerHTML = '<h1>Inicio</h1><p>' + window.api.escapeHtml(data.error) + '</p>';
      return;
    }

    const esc = window.api.escapeHtml;
    let filasHoy = '';
    if (!data.turnosHoy || data.turnosHoy.length === 0) {
      filasHoy = '<tr><td colspan="4">Hoy no hay clases.</td></tr>';
    } else {
      for (const fila of data.turnosHoy) {
        const nombres = fila.aceptados && fila.aceptados.length ? fila.aceptados.map(esc).join(', ') : 'Nadie';
        filasHoy +=
          '<tr><td>' + esc(fila.hora) + '</td><td>' + esc(window.app.tipoDeTurno(fila.tipo)) + '</td>' +
          '<td>' + nombres + '</td><td>' + fila.lugares + '</td></tr>';
      }
    }

    let filasPedidos = '';
    const pedidos = data.pendientes || [];
    if (pedidos.length === 0) {
      filasPedidos = '<tr><td colspan="2">No hay pedidos pendientes.</td></tr>';
    } else {
      for (const fila of pedidos) {
        filasPedidos += '<tr><td>' + esc(fila.nombre) + '</td><td>' + esc(fila.dia) + ' ' + esc(fila.hora) + '</td></tr>';
      }
    }

    let filasDeben = '';
    const deben = data.deben || [];
    if (deben.length === 0) {
      filasDeben = '<tr><td>Nadie de este entrenador debe la cuota de este mes.</td></tr>';
    } else {
      for (const fila of deben) filasDeben += '<tr><td>' + esc(fila.nombre) + '</td></tr>';
    }

    let recuperaciones = '';
    if (data.recuperaciones && data.recuperaciones.length > 0) {
      recuperaciones = '<h2>Recuperaciones de hoy</h2><table><thead><tr><th>Practicante</th><th>De</th><th>A</th><th>Motivo</th></tr></thead><tbody>';
      for (const r of data.recuperaciones) {
        recuperaciones += '<tr><td>' + esc(r.nombre) + '</td><td>' + esc(r.desde) + '</td><td>' + esc(r.hasta) + '</td><td>' + esc(r.motivo) + '</td></tr>';
      }
      recuperaciones += '</tbody></table>';
    }

    const aviso = avisos[avisoParam] || '';
    tablero.innerHTML =
      '<h1>Inicio</h1>' +
      '<div class="cifras">' +
      '<div class="cifra"><strong>' + data.turnosHoy.length + '</strong><span>clases hoy</span></div>' +
      '<div class="cifra"><strong>' + (data.turnosHoy.reduce((n, t) => n + (t.aceptados ? t.aceptados.length : 0), 0)) + '</strong><span>practicantes hoy</span></div>' +
      '<div class="cifra"><strong>' + pedidos.length + '</strong><span>pedidos pendientes</span></div>' +
      '<div class="cifra"><strong>' + data.aCargo + '</strong><span>a cargo</span></div>' +
      '</div>' +
      '<p id="aviso">' + esc(aviso) + '</p>' +
      '<h2>Clases de hoy</h2>' +
      '<p>Día: ' + esc(data.dia) + '.</p>' +
      '<table><thead><tr><th>Hora</th><th>Tipo</th><th>Aceptados</th><th>Lugares</th></tr></thead><tbody id="lista-clases-hoy">' + filasHoy + '</tbody></table>' +
      recuperaciones +
      '<h2>Pedidos pendientes</h2>' +
      '<table><thead><tr><th>Practicante</th><th>Turno</th></tr></thead><tbody>' + filasPedidos + '</tbody></table>' +
      '<h2>Deben la cuota</h2>' +
      '<table><thead><tr><th>Nombre</th></tr></thead><tbody id="lista-deben-entrenador">' + filasDeben + '</tbody></table>' +
      '<div id="conversaciones"></div>';

    await renderizarChat(chatParam, buscarParam, data.sugeridos || []);
  } catch (error) {
    tablero.innerHTML = '<h1>Inicio</h1><p>No se pudo leer la base.</p>';
  }

  async function renderizarChat(chatAbierto, buscar, sugeridos) {
    const container = document.getElementById('conversaciones');
    if (!container) return;
    const esc = window.api.escapeHtml;
    let html = '<section id="chat" data-ruta-menu="/entrenador/menu.html" data-param-chat="chat"><h2>Chat</h2>';
    html += '<form class="buscar-chat" method="get" action="/entrenador/menu.html#chat" autocomplete="off">' +
      '<p><label for="buscar-chat">Buscar por nombre</label>' +
      '<input id="buscar-chat" name="buscar" type="search" maxlength="120" value="' + esc(buscar) + '" autocomplete="off"></p></form>' +
      '<div id="resultado-buscar">';
    if (buscar.trim()) {
      const usuarios = await window.api.get('/api/usuarios/buscar?q=' + encodeURIComponent(buscar));
      const lista = usuarios.usuarios || usuarios.personas || [];
      if (lista.length === 0) html += '<p>No hay nadie con ese nombre.</p>';
      else {
        html += '<nav class="chats chats-iniciar" aria-label="Resultado de la búsqueda">';
        for (const u of lista) {
          html += '<a href="?chat=' + u.id_usuario + '#chat"><span>' + esc(u.nombre) + '</span><span class="iniciar-chat">Iniciar</span></a>';
        }
        html += '</nav>';
      }
    }
    html += '</div>';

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

    if (chatAbierto > 0) {
      const dataMensajes = await window.api.get('/api/mensajes/' + chatAbierto);
      const mensajes = dataMensajes.mensajes || [];
      const nombre = listaChats.find((c) => c.id_usuario === chatAbierto)?.nombre || 'Usuario';
      html += '<div class="chat-abierto"><p class="chat-titulo">' + esc(nombre) + '</p>';
      for (const m of mensajes) {
        html += '<div class="charla"><div class="mensaje"><p class="quien">' + esc(m.nombre_autor) + '</p><p>' + esc(m.texto) + '</p>' +
          '<div class="acciones"><form class="form-borrar-mensaje" data-id-mensaje="' + m.id_mensaje + '" data-id-usuario="' + chatAbierto + '">' +
          '<button class="borrar" type="submit">Borrar</button></form></div></div></div>';
      }
      html += '<form id="form-enviar-mensaje" data-id-usuario="' + chatAbierto + '">' +
        '<p><label for="texto-chat">Mensaje</label><input id="texto-chat" name="texto" type="text" maxlength="255" required></p>' +
        '<p class="pedir-semana"><button type="submit">Enviar</button></p></form></div>';
    }
    html += '</section>';
    container.innerHTML = html;
    window.app.activarAtlasTablas();

    const formEnviar = document.getElementById('form-enviar-mensaje');
    if (formEnviar) {
      formEnviar.addEventListener('submit', async (e) => {
        e.preventDefault();
        const texto = formEnviar.querySelector('[name="texto"]').value.trim();
        const idUsuario = Number(formEnviar.dataset.idUsuario);
        if (!texto) {
          window.location.href = '?chat=' + idUsuario + '&aviso=vacio#chat';
          return;
        }
        try {
          await window.api.post('/api/mensajes', { id_destinatario: idUsuario, texto });
          window.location.href = '?chat=' + idUsuario + '&aviso=enviado#chat';
        } catch (error) {
          const aviso = document.getElementById('aviso');
          if (aviso) aviso.textContent = error.message;
        }
      });
    }
    document.querySelectorAll('.form-borrar-mensaje').forEach((form) => {
      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const idMensaje = Number(form.dataset.idMensaje);
        const idUsuario = Number(form.dataset.idUsuario);
        try {
          await window.api.delete('/api/mensajes/' + idMensaje);
          window.location.href = '?chat=' + idUsuario + '&aviso=quitado#chat';
        } catch (error) {
          const aviso = document.getElementById('aviso');
          if (aviso) aviso.textContent = error.message;
        }
      });
    });
  }
})();
