(async function() {
  const user = await window.app.init('practicante');
  if (!user) return;
  
  const urlParams = new URLSearchParams(window.location.search);
  const chatParam = Number(urlParams.get('chat'));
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
  
  // Cargar información del practicante
  await cargarDashboard(user);
  await renderizarChat(chatParam, buscarParam);
  
  if (avisoParam && avisos[avisoParam] && document.getElementById('aviso-chat')) {
    document.getElementById('aviso-chat').textContent = avisos[avisoParam];
  }
  
  async function cargarDashboard(user) {
    const container = document.getElementById('tablero');
    
    try {
      const practicante = await window.api.get('/api/practicantes/' + user.id_usuario);
      
      let html = '<section>';
      html += `<h2>Estado</h2>`;
      html += `<p>Cuota al día: <strong>${practicante.cuota_al_dia ? 'Sí' : 'No'}</strong></p>`;
      html += `<p>Estado: <strong>${practicante.estado}</strong></p>`;
      html += '</section>';
      
      const solicitudes = await window.api.get('/api/solicitudes/practicante?estado=aceptada');
      html += '<section><h2>Mis horarios</h2>';
      if (solicitudes.solicitudes && solicitudes.solicitudes.length > 0) {
        html += '<ul>';
        solicitudes.solicitudes.forEach(s => {
          html += `<li>${s.dia} ${s.hora}</li>`;
        });
        html += '</ul>';
      } else {
        html += '<p>No tienes horarios aceptados</p>';
      }
      html += '</section>';
      
      html += '<div id="conversaciones"></div>';
      
      container.innerHTML = html;
    } catch (error) {
      container.innerHTML = '<p>Error cargando información</p>';
    }
  }
  
  async function renderizarChat(chatAbierto, buscar) {
    const container = document.getElementById('conversaciones');
    if (!container) return;
    
    try {
      let html = '<section id="chat"><h2>Chat</h2>';
      
      html += `<form class="buscar-chat" method="get" autocomplete="off">
        <p><label for="buscar-chat">Buscar por nombre</label>
        <input id="buscar-chat" name="buscar" type="search" maxlength="120" value="${window.api.escapeHtml(buscar)}" autocomplete="off"></p>
      </form>
      <div id="resultado-buscar">`;
      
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
})();
