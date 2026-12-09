(async function() {
  await window.app.init('entrenador');
  
  // Cargar clases de hoy y solicitudes pendientes
  async function cargarDashboard() {
    const container = document.getElementById('dashboard') || document.querySelector('main');
    
    try {
      const solicitudes = await window.api.get('/api/solicitudes/entrenador?estado=pendiente');
      
      let html = '<section><h2>Solicitudes pendientes</h2>';
      if (solicitudes.solicitudes && solicitudes.solicitudes.length > 0) {
        html += `<p>Tienes ${solicitudes.solicitudes.length} solicitudes pendientes</p>`;
        html += '<ul>';
        solicitudes.solicitudes.forEach(s => {
          html += `<li>${window.api.escapeHtml(s.nombre_practicante)} - ${s.dia} ${window.app.formatearHora(s.hora)}</li>`;
        });
        html += '</ul>';
      } else {
        html += '<p>No hay solicitudes pendientes</p>';
      }
      html += '</section>';
      
      container.innerHTML = html;
    } catch (error) {
      container.innerHTML = '<p>Error cargando dashboard</p>';
    }
  }
  
  cargarDashboard();
})();
