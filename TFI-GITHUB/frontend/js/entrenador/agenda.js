(async function() {
  await window.app.init('entrenador');
  
  await cargarAgenda();
  
  async function cargarAgenda() {
    try {
      const data = await window.api.get('/api/agenda');
      const container = document.getElementById('agenda') || document.querySelector('main');
      
      if (!data.turnos || data.turnos.length === 0) {
        container.innerHTML = '<p>No hay turnos en la agenda</p>';
        return;
      }
      
      // Agrupar por día
      const porDia = {};
      data.turnos.forEach(t => {
        if (!porDia[t.dia]) porDia[t.dia] = [];
        porDia[t.dia].push(t);
      });
      
      let html = '<h2>Agenda</h2>';
      for (const [dia, turnos] of Object.entries(porDia)) {
        html += `<h3>${dia}</h3><ul>`;
        turnos.forEach(t => {
          html += `<li>${window.app.formatearHora(t.hora)} - ${t.tipo} (${t.cupo} lugares)</li>`;
        });
        html += '</ul>';
      }
      container.innerHTML = html;
    } catch (error) {
      console.error('Error cargando agenda:', error);
    }
  }
  
  const form = document.getElementById('form-turno');
  if (form) {
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const formData = new FormData(form);
      
      // Recopilar horas seleccionadas
      const horas = [];
      formData.getAll('hora').forEach(h => {
        if (h) horas.push(h);
      });
      
      const data = {
        dia: formData.get('dia'),
        horas: horas,
        cupo: parseInt(formData.get('cupo')),
        tipo: formData.get('tipo')
      };
      
      try {
        await window.api.post('/api/agenda', data);
        alert('Turnos creados');
        form.reset();
        cargarAgenda();
      } catch (error) {
        alert('Error: ' + error.message);
      }
    });
  }
})();
