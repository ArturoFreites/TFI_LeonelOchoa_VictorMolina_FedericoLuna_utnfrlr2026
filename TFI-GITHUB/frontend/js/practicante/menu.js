(async function() {
  const user = await window.app.init('practicante');
  if (!user) return;
  
  // Cargar información del practicante
  const container = document.getElementById('dashboard') || document.querySelector('main');
  
  try {
    // Obtener datos del practicante
    const practicante = await window.api.get('/api/practicantes/' + user.id_usuario);
    
    let html = '<section>';
    html += `<h2>Estado</h2>`;
    html += `<p>Cuota al día: <strong>${practicante.cuota_al_dia ? 'Sí' : 'No'}</strong></p>`;
    html += `<p>Estado: <strong>${practicante.estado}</strong></p>`;
    html += '</section>';
    
    // Horarios
    const solicitudes = await window.api.get('/api/solicitudes/practicante?estado=aceptada');
    html += '<section><h2>Mis horarios</h2>';
    if (solicitudes.solicitudes && solicitudes.solicitudes.length > 0) {
      html += '<ul>';
      solicitudes.solicitudes.forEach(s => {
        html += `<li>${s.dia} ${window.app.formatearHora(s.hora)}</li>`;
      });
      html += '</ul>';
    } else {
      html += '<p>No tienes horarios aceptados</p>';
    }
    html += '</section>';
    
    container.innerHTML = html;
  } catch (error) {
    container.innerHTML = '<p>Error cargando información</p>';
  }
})();
