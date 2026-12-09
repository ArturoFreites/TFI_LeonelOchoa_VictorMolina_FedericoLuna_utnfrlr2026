/**
 * Menú principal del administrador - Idéntico al original
 */

(async function () {
  const iniciado = await window.app.init('administrador');
  if (!iniciado) return;

  const urlParams = new URLSearchParams(window.location.search);
  const chatParam = Number(urlParams.get('chat'));
  const buscarParam = urlParams.get('buscar') || '';
  const avisoParam = urlParams.get('aviso');
  
  const avisos = {
    enviado: 'El mensaje quedó guardado.',
    vacio: 'Falta el mensaje.',
    ajena: 'Ese chat no está.',
    borrada: 'El mensaje quedó borrado.'
  };
  
  // Cargar tablero completo
  await cargarTablero();

  // Cargar y renderizar el chat
  await renderizarChat(chatParam, buscarParam);
  
  if (avisoParam && avisos[avisoParam] && document.getElementById('aviso-chat')) {
    document.getElementById('aviso-chat').textContent = avisos[avisoParam];
  }
})();

async function cargarTablero() {
  try {
    const data = await window.api.get('/api/tablero/admin');
    
    // Renderizar cifras
    const cifrasHtml = `
      <div class="cifras">
        <div class="cifra"><strong>${window.app.formatearPesos(data.cifras.esperado)}</strong><span>esperado</span></div>
        <div class="cifra"><strong>${window.app.formatearPesos(data.cifras.cobrado)}</strong><span>cobrado</span></div>
        <div class="cifra"><strong>${data.cifras.deben}</strong><span>deben la cuota</span></div>
        <div class="cifra"><strong>${data.cifras.pendientes}</strong><span>pedidos pendientes</span></div>
      </div>
    `;
    
    // Tabla de morosos (paginar de 10 en 10)
    let tablaMorosos = '<h2>Deben la cuota</h2><table><thead><tr><th>Nombre</th><th>Estado</th></tr></thead><tbody id="lista-deben">';
    if (data.morosos.length === 0) {
      tablaMorosos += '<tr><td colspan="2">Nadie debe la cuota de este mes.</td></tr>';
    } else {
      for (const fila of data.morosos) {
        tablaMorosos += `<tr><td>${window.api.escapeHtml(fila.nombre)}</td><td>${window.api.escapeHtml(fila.estado)}</td></tr>`;
      }
    }
    tablaMorosos += '</tbody></table>';
    
    // Tabla de clases de hoy
    let tablaHoy = `<h2>Clases de hoy</h2><p>Día: ${window.api.escapeHtml(data.dia)}.</p><table><thead><tr><th>Hora</th><th>Entrenador</th><th>Tipo</th><th>Aceptados</th><th>Lugares</th></tr></thead><tbody id="lista-clases-hoy">`;
    if (data.turnosHoy.length === 0) {
      tablaHoy += '<tr><td colspan="5">Hoy no hay turnos.</td></tr>';
    } else {
      for (const turno of data.turnosHoy) {
        const nombres = turno.aceptados.length > 0 ? turno.aceptados.join(', ') : 'Nadie';
        const tipo = window.app.tipoDeTurno(turno.tipo);
        tablaHoy += `<tr>
          <td>${window.api.escapeHtml(turno.hora)}</td>
          <td>${window.api.escapeHtml(turno.entrenador)}</td>
          <td>${tipo}</td>
          <td>${window.api.escapeHtml(nombres)}</td>
          <td>${turno.lugares}</td>
        </tr>`;
      }
    }
    tablaHoy += '</tbody></table>';
    
    // Tabla de recuperaciones
    let tablaRecuperaciones = '';
    if (data.recuperaciones && data.recuperaciones.length > 0) {
      tablaRecuperaciones = '<h2>Recuperaciones de hoy</h2><table><thead><tr><th>Practicante</th><th>De</th><th>A</th><th>Motivo</th></tr></thead><tbody>';
      for (const r of data.recuperaciones) {
        tablaRecuperaciones += `<tr>
          <td>${window.api.escapeHtml(r.nombre)}</td>
          <td>${window.api.escapeHtml(r.desde)}</td>
          <td>${window.api.escapeHtml(r.hasta)}</td>
          <td>${window.api.escapeHtml(r.motivo)}</td>
        </tr>`;
      }
      tablaRecuperaciones += '</tbody></table>';
    }
    
    // Insertar todo en el tablero
    const tablero = document.getElementById('tablero');
    if (tablero) {
      tablero.innerHTML = `
        <h1>Inicio</h1>
        ${cifrasHtml}
        <p id="aviso"></p>
        ${tablaMorosos}
        ${tablaHoy}
        ${tablaRecuperaciones}
        <div id="conversaciones"></div>
      `;
    }
  } catch (error) {
    console.error('Error cargando tablero:', error);
    const tablero = document.getElementById('tablero');
    if (tablero) {
      tablero.innerHTML = '<p>Error al cargar el tablero</p>';
    }
  }
}

async function renderizarChat(chatAbierto, buscar) {
  const container = document.getElementById('conversaciones');
  if (!container) return;
  
  try {
    let html = '<section id="chat" data-ruta-menu="/administrador/menu.html" data-param-chat="chat"><h2>Chat</h2>';
    
    html += `<form class="buscar-chat" method="get" action="/administrador/menu.html#chat" autocomplete="off">
      <p><label for="buscar-chat">Buscar por nombre</label>
      <input id="buscar-chat" name="buscar" type="search" maxlength="120" value="${window.api.escapeHtml(buscar)}" autocomplete="off"></p>
    </form>
    <div id="resultado-buscar">`;
    
    // Si hay búsqueda, mostrar resultados
    if (buscar.trim()) {
      const usuarios = await window.api.get(`/api/usuarios/buscar?q=${encodeURIComponent(buscar)}`);
      if (usuarios.usuarios && usuarios.usuarios.length > 0) {
        html += '<nav class="chats chats-iniciar" aria-label="Resultado de la búsqueda">';
        for (const u of usuarios.usuarios) {
          const actual = u.id_usuario === chatAbierto ? ' aria-current="page"' : '';
          html += `<a href="?chat=${u.id_usuario}#chat"${actual}>
            <span>${window.api.escapeHtml(u.nombre)}</span>
            <span class="iniciar-chat">Iniciar</span>
          </a>`;
        }
        html += '</nav>';
      } else {
        html += '<p>No hay nadie con ese nombre.</p>';
      }
    }
    html += '</div>';
    
    // Chats iniciados
    const data = await window.api.get('/api/mensajes');
    const conversaciones = data.conversaciones || [];
    
    html += '<h3 class="chats-titulo">Chats iniciados</h3>';
    if (conversaciones.length === 0) {
      html += '<p>Todavía no hay chats iniciados.</p>';
    } else {
      html += '<nav class="chats chats-lista" id="lista-chats-iniciados" aria-label="Chats iniciados">';
      for (const conv of conversaciones) {
        const actual = conv.id_otro_usuario === chatAbierto ? ' aria-current="page"' : '';
        html += `<a class="chat-item" href="?chat=${conv.id_otro_usuario}#chat"${actual} data-nombre="${window.api.escapeHtml(conv.nombre_otro_usuario.toLowerCase())}">${window.api.escapeHtml(conv.nombre_otro_usuario)}</a>`;
      }
      html += '</nav>';
    }
    
    // Si hay un chat abierto, mostrar mensajes
    if (chatAbierto > 0) {
      const dataMensajes = await window.api.get(`/api/mensajes/${chatAbierto}`);
      const mensajes = dataMensajes.mensajes || [];
      const nombre = conversaciones.find(c => c.id_otro_usuario === chatAbierto)?.nombre_otro_usuario || 'Usuario';
      
      html += `<div class="chat-abierto">
        <p class="chat-titulo">${window.api.escapeHtml(nombre)}</p>
        <p id="aviso-chat"></p>`;
      
      for (const m of mensajes) {
        html += `<div class="charla"><div class="mensaje">
          <p class="quien">${window.api.escapeHtml(m.nombre_autor)}</p>
          <p>${window.api.escapeHtml(m.texto)}</p>
          <div class="acciones">
            <form method="post" data-id-mensaje="${m.id_mensaje}" data-id-usuario="${chatAbierto}" class="form-borrar-mensaje">
              <button class="borrar" type="submit">Borrar</button>
            </form>
          </div>
        </div></div>`;
      }
      
      html += `<form method="post" id="form-enviar-mensaje" data-id-usuario="${chatAbierto}">
        <p><label for="texto-chat">Mensaje</label>
        <input id="texto-chat" name="texto" type="text" maxlength="255" required></p>
        <p class="pedir-semana"><button type="submit">Enviar</button></p>
      </form></div>`;
    }
    
    html += '</section>';
    container.innerHTML = html;
    window.app.activarAtlasTablas();
    
    // Event listeners
    const formEnviar = document.getElementById('form-enviar-mensaje');
    if (formEnviar) {
      formEnviar.addEventListener('submit', async (e) => {
        e.preventDefault();
        const texto = formEnviar.querySelector('[name="texto"]').value;
        const idUsuario = Number(formEnviar.dataset.idUsuario);
        
        try {
          await window.api.post('/api/mensajes', { id_destinatario: idUsuario, texto });
          window.location.href = `?chat=${idUsuario}&aviso=enviado#chat`;
        } catch (error) {
          alert('Error: ' + error.message);
        }
      });
    }
    
    document.querySelectorAll('.form-borrar-mensaje').forEach(form => {
      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const idMensaje = Number(form.dataset.idMensaje);
        const idUsuario = Number(form.dataset.idUsuario);
        
        try {
          await window.api.delete(`/api/mensajes/${idMensaje}`);
          window.location.href = `?chat=${idUsuario}&aviso=borrada#chat`;
        } catch (error) {
          alert('Error: ' + error.message);
        }
      });
    });
  } catch (error) {
    console.error('Error renderizando chat:', error);
    container.innerHTML = '<p>Error al cargar el chat</p>';
  }
}
