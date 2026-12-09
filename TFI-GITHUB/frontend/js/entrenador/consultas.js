(async function() {
  await window.app.init('entrenador');
  
  await cargarConsultas();
  
  async function cargarConsultas() {
    try {
      const data = await window.api.get('/api/consultas/entrenador');
      const container = document.getElementById('consultas') || document.querySelector('main');
      
      if (!data.consultas || data.consultas.length === 0) {
        container.innerHTML = '<p>No hay consultas</p>';
        return;
      }
      
      let html = '<h2>Consultas</h2>';
      data.consultas.forEach(c => {
        html += `<div class="consulta">
          <p><strong>${window.api.escapeHtml(c.nombre_practicante)}:</strong> ${window.api.escapeHtml(c.pregunta)}</p>`;
        if (c.respuesta) {
          html += `<p><em>Respuesta:</em> ${window.api.escapeHtml(c.respuesta)}</p>`;
        } else {
          html += `<form class="form-responder" data-id="${c.id_consulta}">
            <textarea name="respuesta" placeholder="Escribe tu respuesta..." required></textarea>
            <button type="submit">Responder</button>
          </form>`;
        }
        html += '</div>';
      });
      container.innerHTML = html;
      
      // Agregar listeners a forms de respuesta
      document.querySelectorAll('.form-responder').forEach(form => {
        form.addEventListener('submit', async (e) => {
          e.preventDefault();
          const idConsulta = form.dataset.id;
          const respuesta = form.querySelector('[name="respuesta"]').value;
          
          try {
            await window.api.post('/api/consultas/responder', { 
              id_consulta: parseInt(idConsulta), 
              respuesta 
            });
            alert('Respuesta enviada');
            cargarConsultas();
          } catch (error) {
            alert('Error: ' + error.message);
          }
        });
      });
    } catch (error) {
      console.error('Error cargando consultas:', error);
    }
  }
})();
