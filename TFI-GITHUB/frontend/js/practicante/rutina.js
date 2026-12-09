(async function() {
  const user = await window.app.init('practicante');
  if (!user) return;
  
  const container = document.getElementById('rutinas') || document.querySelector('main');
  
  try {
    // Obtener ID del practicante
    const practicante = await window.api.get('/api/practicantes/' + user.id_usuario);
    if (!practicante || !practicante.id_practicante) {
      container.innerHTML = '<p>No se pudo cargar tu información</p>';
      return;
    }
    
    // Obtener rutinas asignadas
    const data = await window.api.get(`/api/rutinas/practicante/${practicante.id_practicante}`);
    
    if (!data.rutinas || data.rutinas.length === 0) {
      container.innerHTML = '<p>No tienes rutinas asignadas</p>';
      return;
    }
    
    let html = '<h2>Mis rutinas</h2>';
    data.rutinas.forEach(r => {
      html += `<div class="rutina">
        <h3>${window.api.escapeHtml(r.nombre)}</h3>`;
      
      if (r.alimentacion) {
        html += `<p><strong>Alimentación:</strong> ${window.api.escapeHtml(r.alimentacion)}</p>`;
      }
      if (r.descanso_cuidado) {
        html += `<p><strong>Descanso:</strong> ${window.api.escapeHtml(r.descanso_cuidado)}</p>`;
      }
      
      if (r.ejercicios && r.ejercicios.length > 0) {
        html += '<table><thead><tr><th>Ejercicio</th><th>Series</th><th>Repeticiones</th></tr></thead><tbody>';
        r.ejercicios.forEach(ej => {
          html += `<tr>
            <td>${window.api.escapeHtml(ej.nombre)}</td>
            <td>${ej.series}</td>
            <td>${ej.repeticiones}</td>
          </tr>`;
        });
        html += '</tbody></table>';
      }
      
      html += '</div>';
    });
    
    container.innerHTML = html;
  } catch (error) {
    console.error('Error cargando rutinas:', error);
    container.innerHTML = '<p>Error cargando rutinas</p>';
  }
})();
