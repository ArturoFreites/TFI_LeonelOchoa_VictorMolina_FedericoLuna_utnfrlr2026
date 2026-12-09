(async function() {
  await window.app.init('entrenador');
  
  await cargarSolicitudes();
  
  async function cargarSolicitudes() {
    try {
      const data = await window.api.get('/api/solicitudes/entrenador');
      const container = document.getElementById('solicitudes') || document.querySelector('main');
      
      if (!data.solicitudes || data.solicitudes.length === 0) {
        container.innerHTML = '<p>No hay solicitudes</p>';
        return;
      }
      
      // Agrupar por estado
      const pendientes = data.solicitudes.filter(s => s.estado === 'pendiente');
      const aceptadas = data.solicitudes.filter(s => s.estado === 'aceptada');
      const bajasPedidas = data.solicitudes.filter(s => s.estado === 'baja_pedida');
      
      let html = '<h2>Solicitudes</h2>';
      
      if (pendientes.length > 0) {
        html += '<h3>Pendientes</h3><table><thead><tr><th>Practicante</th><th>Día</th><th>Hora</th><th>Acciones</th></tr></thead><tbody>';
        pendientes.forEach(s => {
          html += `<tr>
            <td>${window.api.escapeHtml(s.nombre_practicante)}</td>
            <td>${s.dia}</td>
            <td>${window.app.formatearHora(s.hora)}</td>
            <td>
              <button onclick="aceptarSolicitud(${s.id_solicitud})">Aceptar</button>
              <button onclick="rechazarSolicitud(${s.id_solicitud})">Rechazar</button>
            </td>
          </tr>`;
        });
        html += '</tbody></table>';
      }
      
      if (bajasPedidas.length > 0) {
        html += '<h3>Bajas pedidas</h3><table><thead><tr><th>Practicante</th><th>Día</th><th>Hora</th><th>Acciones</th></tr></thead><tbody>';
        bajasPedidas.forEach(s => {
          html += `<tr>
            <td>${window.api.escapeHtml(s.nombre_practicante)}</td>
            <td>${s.dia}</td>
            <td>${window.app.formatearHora(s.hora)}</td>
            <td>
              <button onclick="aceptarBaja(${s.id_solicitud})">Aceptar baja</button>
              <button onclick="rechazarBaja(${s.id_solicitud})">Rechazar baja</button>
            </td>
          </tr>`;
        });
        html += '</tbody></table>';
      }
      
      if (aceptadas.length > 0) {
        html += '<h3>Aceptadas</h3><table><thead><tr><th>Practicante</th><th>Día</th><th>Hora</th><th>Acciones</th></tr></thead><tbody>';
        aceptadas.forEach(s => {
          html += `<tr>
            <td>${window.api.escapeHtml(s.nombre_practicante)}</td>
            <td>${s.dia}</td>
            <td>${window.app.formatearHora(s.hora)}</td>
            <td><button onclick="darBaja(${s.id_solicitud})">Dar de baja</button></td>
          </tr>`;
        });
        html += '</tbody></table>';
      }
      
      container.innerHTML = html;
    } catch (error) {
      console.error('Error cargando solicitudes:', error);
    }
  }
  
  window.aceptarSolicitud = async (id) => {
    try {
      await window.api.post('/api/solicitudes/aceptar', { id_solicitud: id });
      alert('Solicitud aceptada');
      cargarSolicitudes();
    } catch (error) {
      alert('Error: ' + error.message);
    }
  };
  
  window.rechazarSolicitud = async (id) => {
    try {
      await window.api.post('/api/solicitudes/rechazar', { id_solicitud: id });
      alert('Solicitud rechazada');
      cargarSolicitudes();
    } catch (error) {
      alert('Error: ' + error.message);
    }
  };
  
  window.aceptarBaja = async (id) => {
    try {
      await window.api.post('/api/solicitudes/aceptar-baja', { id_solicitud: id });
      alert('Baja aceptada');
      cargarSolicitudes();
    } catch (error) {
      alert('Error: ' + error.message);
    }
  };
  
  window.rechazarBaja = async (id) => {
    try {
      await window.api.post('/api/solicitudes/rechazar-baja', { id_solicitud: id });
      alert('Baja rechazada');
      cargarSolicitudes();
    } catch (error) {
      alert('Error: ' + error.message);
    }
  };
  
  window.darBaja = async (id) => {
    if (!confirm('¿Dar de baja este horario?')) return;
    try {
      await window.api.post('/api/solicitudes/dar-baja', { id_solicitud: id });
      alert('Baja registrada');
      cargarSolicitudes();
    } catch (error) {
      alert('Error: ' + error.message);
    }
  };
})();
