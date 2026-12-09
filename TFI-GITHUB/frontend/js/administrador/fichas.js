(async function() {
  await window.app.init('administrador');
  
  const params = new URLSearchParams(window.location.search);
  const ver = params.get('ver') || 'practicantes';
  
  if (ver === 'practicantes') {
    await cargarPracticantes();
  } else if (ver === 'entrenadores') {
    await cargarEntrenadores();
  }
  
  async function cargarPracticantes() {
    try {
      const data = await window.api.get('/api/practicantes');
      const container = document.getElementById('lista-practicantes') || document.querySelector('main');
      
      if (!data.practicantes || data.practicantes.length === 0) {
        container.innerHTML = '<p>No hay practicantes</p>';
        return;
      }
      
      let html = '<h2>Practicantes</h2><table><thead><tr><th>Nombre</th><th>Estado</th><th>Cuota al día</th><th>Entrenador</th><th>Acciones</th></tr></thead><tbody>';
      data.practicantes.forEach(p => {
        html += `<tr>
          <td>${window.api.escapeHtml(p.nombre)}</td>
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
      const container = document.getElementById('lista-entrenadores') || document.querySelector('main');
      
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
