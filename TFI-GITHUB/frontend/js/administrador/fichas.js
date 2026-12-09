(async function() {
  await window.app.init('administrador');
  
  const params = new URLSearchParams(window.location.search);
  const ver = params.get('ver') || 'practicantes';
  const id = params.get('id');
  
  if (ver === 'practicantes' && id) {
    await cargarDetallePracticante(id);
  } else if (ver === 'practicantes') {
    await cargarPracticantes();
  } else if (ver === 'entrenadores') {
    await cargarEntrenadores();
  }
  
  async function cargarDetallePracticante(idPracticante) {
    try {
      const data = await window.api.get(`/api/practicantes/${idPracticante}`);
      const container = document.getElementById('fichas-vista') || document.querySelector('main');
      
      let html = `
        <h2>Ficha de ${window.api.escapeHtml(data.nombre)}</h2>
        <p><a href="fichas.html">← Volver a la lista</a></p>
        <dl>
          <dt>Nombre:</dt><dd>${window.api.escapeHtml(data.nombre)}</dd>
          <dt>Correo:</dt><dd>${window.api.escapeHtml(data.correo)}</dd>
          <dt>Estado:</dt><dd>${data.estado}</dd>
          <dt>Cuota al día:</dt><dd>${data.cuota_al_dia ? 'Sí' : 'No'}</dd>
          <dt>Entrenador:</dt><dd>${window.api.escapeHtml(data.nombre_entrenador || 'Sin asignar')}</dd>
        </dl>
      `;
      
      container.innerHTML = html;
    } catch (error) {
      console.error('Error cargando detalle:', error);
      document.querySelector('main').innerHTML = `<p>Error: ${error.message}</p>`;
    }
  }
  
  async function cargarPracticantes() {
    try {
      const params = new URLSearchParams(window.location.search);
      const avisos = { baja: 'Quedó inactivo.', alta: 'Quedó activo.', sacado: 'Quedó sacado.' };
      const avisoEl = document.getElementById('aviso');
      if (avisoEl && avisos[params.get('aviso')]) avisoEl.textContent = avisos[params.get('aviso')];

      const data = await window.api.get('/api/practicantes');
      const container = document.getElementById('fichas-vista') || document.querySelector('main');
      const esc = window.api.escapeHtml;
      const lista = data.practicantes || [];
      let html =
        '<nav class="dias" aria-label="Fichas">' +
        '<a href="/administrador/fichas.html?ver=practicantes" class="dia-elegido">Practicantes</a>' +
        '<a href="/administrador/fichas.html?ver=entrenadores">Entrenadores</a></nav>' +
        '<p class="ficha-buscar"><label for="buscar-ficha">Buscar por nombre</label>' +
        '<input id="buscar-ficha" type="search" maxlength="80" autocomplete="off"></p>' +
        '<div class="ficha-lista" id="lista-fichas">';
      if (lista.length === 0) html += '<p>No hay practicantes.</p>';
      for (const fila of lista) {
        const cuota = fila.cuota_al_dia ? 'sí' : 'no';
        const siguiente = fila.estado === 'activo' ? 'inactivo' : 'activo';
        html +=
          '<article class="ficha-item" data-nombre="' + esc(String(fila.nombre).toLowerCase()) + '">' +
          '<p class="ficha-nombre">' + esc(fila.nombre) + '</p>' +
          '<p class="ficha-dato">' + esc(fila.estado) + ' · Cuota ' + cuota + '</p>' +
          '<p class="ficha-dato">Sin turno aceptado</p>' +
          '<form class="form-estado" data-id="' + fila.id_practicante + '" data-estado="' + siguiente + '">' +
          '<button type="submit">' + (fila.estado === 'activo' ? 'Dar de baja' : 'Activar') + '</button></form></article>';
      }
      html += '</div>';
      container.innerHTML = html;
      container.querySelectorAll('.form-estado').forEach((form) => {
        form.addEventListener('submit', async (e) => {
          e.preventDefault();
          const id = form.dataset.id;
          const estado = form.dataset.estado;
          await window.api.put('/api/practicantes/' + id + '/estado', { estado });
          window.location.href = 'fichas.html?aviso=' + (estado === 'inactivo' ? 'baja' : 'alta');
        });
      });
      window.app.activarAtlasTablas();
    } catch (error) {
      console.error('Error cargando practicantes:', error);
    }
  }
  
  async function cargarEntrenadores() {
    try {
      const data = await window.api.get('/api/usuarios/entrenadores');
      const container = document.getElementById('fichas-vista') || document.querySelector('main');
      
      if (!data.entrenadores || data.entrenadores.length === 0) {
        container.innerHTML = '<p>No hay entrenadores</p>';
        return;
      }
      
      let html = '<h2>Entrenadores</h2><ul>';
      data.entrenadores.forEach(e => {
        html += `<li><a href="?ver=entrenadores&id=${e.id_entrenador}">${window.api.escapeHtml(e.nombre)}</a></li>`;
      });
      html += '</ul>';
      container.innerHTML = html;
    } catch (error) {
      console.error('Error cargando entrenadores:', error);
    }
  }
  
  window.cambiarEstado = async function(idPracticante, nuevoEstado) {
    try {
      await window.api.put(`/api/practicantes/${idPracticante}/estado`, { estado: nuevoEstado });
      alert('Estado actualizado');
      cargarPracticantes();
    } catch (error) {
      alert('Error: ' + error.message);
    }
  };
})();
