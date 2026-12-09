(async function() {
  const user = await window.app.init('practicante');
  if (!user) return;
  
  // Cargar turnos disponibles y solicitudes del practicante
  async function cargar() {
    try {
      const solicitudes = await window.api.get('/api/solicitudes/practicante');
      const container = document.querySelector('tbody');
      
      if (!solicitudes.solicitudes || solicitudes.solicitudes.length === 0) {
        container.innerHTML = '<p>No tienes horarios solicitados</p>';
        return;
      }
      
      let html = '';
      solicitudes.solicitudes.forEach(s => {
        html += `<tr>
          <td>${s.dia || '-'}</td>
          <td>${s.hora ? window.app.formatearHora(s.hora) : '-'}</td>
          <td>${window.api.escapeHtml(s.nombre_entrenador || '-')}</td>
          <td>${s.estado}</td>
          <td>${s.estado === 'aceptada' ? '<button onclick="darBaja(' + s.id_solicitud + ')">Dar baja</button>' : '-'}</td>
        </tr>`;
      });
      container.innerHTML = html;
    } catch (error) {
      console.error('Error cargando horarios:', error);
    }
  }
  
  cargar();
})();
