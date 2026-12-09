(async function() {
  const user = await window.app.init('practicante');
  if (!user) return;
  
  await cargarConsultas();
  
  async function cargarConsultas() {
    try {
      const data = await window.api.get('/api/consultas/practicante');
      const container = document.getElementById('lista-consultas');
      
      if (!container) return;
      
      if (!data.consultas || data.consultas.length === 0) {
        container.innerHTML = '<p>No tienes consultas</p>';
        return;
      }
      
      let html = '';
      data.consultas.forEach(c => {
        html += `<tr>
          <td>${window.api.escapeHtml(c.pregunta)}</td>
          <td>${c.respuesta ? window.api.escapeHtml(c.respuesta) : '<em>Sin respuesta</em>'}</td>
        </tr>`;
      });
      container.innerHTML = html;
    } catch (error) {
      console.error('Error cargando consultas:', error);
    }
  }
  
  const form = document.querySelector('form');
  if (form) {
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const pregunta = form.querySelector('[name="pregunta"]').value;
      const aviso = document.getElementById('aviso');
      
      try {
        await window.api.post('/api/consultas', { pregunta });
        aviso.textContent = 'Consulta enviada exitosamente';
        aviso.classList.remove('error');
        form.reset();
        cargarConsultas();
      } catch (error) {
        aviso.textContent = 'Error: ' + error.message;
        aviso.classList.add('error');
      }
    });
  }
})();
