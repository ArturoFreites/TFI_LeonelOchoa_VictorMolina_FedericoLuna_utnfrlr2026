(async function() {
  const user = await window.app.init('practicante');
  if (!user) return;
  
  // Cargar turnos disponibles y solicitudes del practicante
  async function cargar() {
    try {
      const solicitudes = await window.api.get('/api/solicitudes/practicante');
      const container = document.getElementById('mis-horarios');
      
      if (!solicitudes.solicitudes || solicitudes.solicitudes.length === 0) {
        container.innerHTML = '<p>No tienes horarios solicitados</p>';
        return;
      }
      
      let html = '<ul>';
      solicitudes.solicitudes.forEach(s => {
        html += `<li>${s.dia} ${window.app.formatearHora(s.hora)} - ${s.estado}</li>`;
      });
      html += '</ul>';
      container.innerHTML = html;
    } catch (error) {
      console.error('Error cargando horarios:', error);
    }
  }
  
  cargar();
})();
