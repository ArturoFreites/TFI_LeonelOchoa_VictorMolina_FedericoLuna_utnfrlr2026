(async function() {
  await window.app.init('entrenador');
  
  const form = document.querySelector('form');
  const tbody = document.getElementById('lista-ejercicios');
  
  async function cargarEjercicios() {
    try {
      const data = await window.api.get('/api/ejercicios');
      tbody.innerHTML = '';
      
      if (!data.ejercicios || data.ejercicios.length === 0) {
        tbody.innerHTML = '<tr><td colspan="2">No hay ejercicios</td></tr>';
        return;
      }
      
      data.ejercicios.forEach(ej => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
          <td>${window.api.escapeHtml(ej.nombre)}</td>
          <td>${window.api.escapeHtml(ej.detalle)}</td>
        `;
        tbody.appendChild(tr);
      });
    } catch (error) {
      tbody.innerHTML = '<tr><td colspan="2">Error al cargar ejercicios</td></tr>';
    }
  }
  
  cargarEjercicios();
  
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const formData = new FormData(form);
    const data = Object.fromEntries(formData);
    const aviso = document.getElementById('aviso');
    
    try {
      await window.api.post('/api/ejercicios', data);
      aviso.textContent = 'Ejercicio guardado';
      aviso.classList.remove('error');
      form.reset();
      cargarEjercicios();
    } catch (error) {
      aviso.textContent = error.message;
      aviso.classList.add('error');
    }
  });
})();
