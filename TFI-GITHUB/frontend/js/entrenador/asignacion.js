(async function() {
  await window.app.init('entrenador');
  
  const urlParams = new URLSearchParams(window.location.search);
  const avisoParam = urlParams.get('aviso');
  
  const avisos = {
    asignada: 'La rutina quedó asignada.',
    quitada: 'La asignación quedó quitada.',
    ya: 'Ese practicante ya tiene esa rutina.',
    invalido: 'Faltan datos o no son válidos.'
  };
  
  if (avisoParam && avisos[avisoParam]) {
    document.getElementById('aviso').textContent = avisos[avisoParam];
  }
  
  await cargarAsignaciones();
  await cargarRutinas();
  await cargarPracticantes();
  
  async function cargarAsignaciones() {
    try {
      const data = await window.api.get('/api/rutinas/asignaciones');
      const tbody = document.getElementById('lista-asignacion');
      
      if (!data.asignaciones || data.asignaciones.length === 0) {
        tbody.innerHTML = '<tr><td colspan="3">No hay asignaciones.</td></tr>';
        return;
      }
      
      let html = '';
      data.asignaciones.forEach(a => {
        html += `<tr>
          <td>${window.api.escapeHtml(a.nombre_practicante)}</td>
          <td>${window.api.escapeHtml(a.nombre_rutina)}</td>
          <td><form method="post" data-id="${a.id_asignacion}" class="form-quitar">
            <button type="submit">Quitar</button>
          </form></td>
        </tr>`;
      });
      tbody.innerHTML = html;
    } catch (error) {
      console.error('Error cargando asignaciones:', error);
      document.getElementById('lista-asignacion').innerHTML = '<tr><td colspan="3">Error al cargar asignaciones</td></tr>';
    }
  }
  
  async function cargarRutinas() {
    try {
      const data = await window.api.get('/api/rutinas');
      const select = document.getElementById('id_rutina');
      if (!select) return;
      
      select.innerHTML = '<option value="">Elegir rutina</option>';
      if (data.rutinas && data.rutinas.length > 0) {
        data.rutinas.forEach(r => {
          select.innerHTML += `<option value="${r.id_rutina}">${window.api.escapeHtml(r.nombre)}</option>`;
        });
      }
    } catch (error) {
      console.error('Error cargando rutinas:', error);
    }
  }
  
  async function cargarPracticantes() {
    try {
      const data = await window.api.get('/api/practicantes');
      const select = document.getElementById('id_practicante');
      if (!select) return;
      
      select.innerHTML = '<option value="">Elegir practicante</option>';
      if (data.practicantes && data.practicantes.length > 0) {
        data.practicantes.forEach(p => {
          select.innerHTML += `<option value="${p.id_practicante}">${window.api.escapeHtml(p.nombre)}</option>`;
        });
      }
    } catch (error) {
      console.error('Error cargando practicantes:', error);
    }
  }
  
  const form = document.querySelector('form:not(.form-quitar)');
  if (form) {
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const formData = new FormData(form);
      const idRutina = Number(formData.get('id_rutina'));
      const idPracticante = Number(formData.get('id_practicante'));
      
      if (!idRutina || !idPracticante) {
        window.location.href = '?aviso=invalido';
        return;
      }
      
      try {
        await window.api.post('/api/rutinas/asignar', { id_rutina: idRutina, id_practicante: idPracticante });
        window.location.href = '?aviso=asignada';
      } catch (error) {
        alert('Error: ' + error.message);
      }
    });
  }
  
  document.addEventListener('submit', async function(e) {
    if (e.target.classList.contains('form-quitar')) {
      e.preventDefault();
      const id = Number(e.target.dataset.id);
      
      if (!confirm('¿Quitar esta asignación?')) return;
      
      try {
        await window.api.post('/api/rutinas/asignaciones/quitar', { id_asignacion: id });
        window.location.href = '?aviso=quitada';
      } catch (error) {
        alert('Error: ' + error.message);
      }
    }
  });
})();
