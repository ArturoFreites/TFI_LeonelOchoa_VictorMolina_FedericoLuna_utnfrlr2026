(async function() {
  await window.app.init('entrenador');
  
  await cargarAsignaciones();
  await cargarRutinas();
  await cargarPracticantes();
  
  async function cargarAsignaciones() {
    try {
      const data = await window.api.get('/api/rutinas/asignaciones');
      const container = document.getElementById('lista-asignaciones') || document.querySelector('main');
      
      if (!data.asignaciones || data.asignaciones.length === 0) {
        container.innerHTML = '<p>No hay asignaciones</p>';
        return;
      }
      
      let html = '<h2>Asignaciones</h2><table><thead><tr><th>Practicante</th><th>Rutina</th><th>Acciones</th></tr></thead><tbody>';
      data.asignaciones.forEach(a => {
        html += `<tr>
          <td>${window.api.escapeHtml(a.nombre_practicante)}</td>
          <td>${window.api.escapeHtml(a.nombre_rutina)}</td>
          <td><button onclick="quitarAsignacion(${a.id_asignacion})">Quitar</button></td>
        </tr>`;
      });
      html += '</tbody></table>';
      container.innerHTML = html;
    } catch (error) {
      console.error('Error cargando asignaciones:', error);
    }
  }
  
  async function cargarRutinas() {
    try {
      const data = await window.api.get('/api/rutinas');
      const select = document.getElementById('id_rutina');
      if (!select) return;
      
      select.innerHTML = '<option value="">Seleccionar rutina</option>';
      data.rutinas.forEach(r => {
        select.innerHTML += `<option value="${r.id_rutina}">${window.api.escapeHtml(r.nombre)}</option>`;
      });
    } catch (error) {
      console.error('Error cargando rutinas:', error);
    }
  }
  
  async function cargarPracticantes() {
    try {
      const data = await window.api.get('/api/practicantes');
      const select = document.getElementById('id_practicante');
      if (!select) return;
      
      select.innerHTML = '<option value="">Seleccionar practicante</option>';
      data.practicantes.forEach(p => {
        select.innerHTML += `<option value="${p.id_practicante}">${window.api.escapeHtml(p.nombre)}</option>`;
      });
    } catch (error) {
      console.error('Error cargando practicantes:', error);
    }
  }
  
  const form = document.getElementById('form-asignar');
  if (form) {
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const formData = new FormData(form);
      const data = Object.fromEntries(formData);
      
      try {
        await window.api.post('/api/rutinas/asignar', data);
        alert('Rutina asignada');
        form.reset();
        cargarAsignaciones();
      } catch (error) {
        alert('Error: ' + error.message);
      }
    });
  }
  
  window.quitarAsignacion = async (id) => {
    if (!confirm('¿Quitar esta asignación?')) return;
    try {
      await window.api.post('/api/rutinas/asignaciones/quitar', { id_asignacion: id });
      cargarAsignaciones();
    } catch (error) {
      alert('Error: ' + error.message);
    }
  };
})();
