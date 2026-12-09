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
      const data = await window.api.get('/api/practicantes');
      const container = document.getElementById('fichas-vista') || document.querySelector('main');
      
      if (!data.practicantes || data.practicantes.length === 0) {
        container.innerHTML = '<p>No hay practicantes</p>';
        return;
      }
      
      let html = '<h2>Practicantes</h2><table><thead><tr><th>Nombre</th><th>Estado</th><th>Cuota al día</th><th>Entrenador</th><th>Acciones</th></tr></thead><tbody>';
      data.practicantes.forEach(p => {
        html += `<tr>
          <td><a href="?ver=practicantes&id=${p.id_practicante}">${window.api.escapeHtml(p.nombre)}</a></td>
          <td>${p.estado}</td>
          <td>${p.cuota_al_dia ? 'Sí' : 'No'}</td>
          <td>${window.api.escapeHtml(p.nombre_entrenador || '')}</td>
          <td>
            <button onclick="cambiarEstado(${p.id_practicante}, '${p.estado === 'activo' ? 'inactivo' : 'activo'}')">
              ${p.estado === 'activo' ? 'Dar de baja' : 'Activar'}
            </button>
          </td>
        </tr>`;
      });
      html += '</tbody></table>';
      container.innerHTML = html;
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
