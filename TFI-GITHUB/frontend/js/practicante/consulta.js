(async function() {
  const user = await window.app.init('practicante');
  if (!user) return;
  
  await cargarConsultas();
  
  async function cargarConsultas() {
    try {
      const data = await window.api.get('/api/consultas/practicante');
      const container = document.getElementById('mis-consultas') || document.querySelector('.consultas-lista');
      
      if (!container) return;
      
      if (!data.consultas || data.consultas.length === 0) {
        container.innerHTML = '<p>No tienes consultas</p>';
        return;
      }
      
      let html = '';
      data.consultas.forEach(c => {
        html += `<div class="consulta">
          <p><strong>Tu pregunta:</strong> ${window.api.escapeHtml(c.pregunta)}</p>`;
        if (c.respuesta) {
          html += `<p><strong>Respuesta:</strong> ${window.api.escapeHtml(c.respuesta)}</p>`;
        } else {
          html += `<p><em>Sin respuesta aún</em></p>`;
        }
        html += '</div>';
      });
      container.innerHTML = html;
    } catch (error) {
      console.error('Error cargando consultas:', error);
    }
  }
  
  const form = document.getElementById('form-consulta');
  if (form) {
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const pregunta = form.querySelector('[name="pregunta"]').value;
      
      try {
        await window.api.post('/api/consultas', { pregunta });
        alert('Consulta enviada');
        form.reset();
        cargarConsultas();
      } catch (error) {
        alert('Error: ' + error.message);
      }
    });
  }
})();
