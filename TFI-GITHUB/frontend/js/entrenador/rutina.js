(async function() {
  await window.app.init('entrenador');
  
  const params = new URLSearchParams(window.location.search);
  const idRutina = params.get('id');
  
  await cargarRutinas();
  
  if (idRutina) {
    await cargarDetalleRutina(idRutina);
  }
  
  // Cargar lista de rutinas
  async function cargarRutinas() {
    try {
      const data = await window.api.get('/api/rutinas');
      const select = document.getElementById('rutinas-lista');
      const container = document.getElementById('lista-rutinas') || document.querySelector('.rutinas-disponibles');
      
      if (!data.rutinas || data.rutinas.length === 0) {
        if (container) container.innerHTML = '<p>No hay rutinas creadas</p>';
        return;
      }
      
      if (select) {
        select.innerHTML = '<option value="">Seleccionar rutina</option>';
        data.rutinas.forEach(r => {
          select.innerHTML += `<option value="${r.id_rutina}">${window.api.escapeHtml(r.nombre)}</option>`;
        });
      }
      
      if (container) {
        let html = '<ul>';
        data.rutinas.forEach(r => {
          html += `<li><a href="?id=${r.id_rutina}">${window.api.escapeHtml(r.nombre)}</a></li>`;
        });
        html += '</ul>';
        container.innerHTML = html;
      }
    } catch (error) {
      console.error('Error cargando rutinas:', error);
    }
  }
  
  // Cargar detalle de una rutina
  async function cargarDetalleRutina(id) {
    try {
      const rutina = await window.api.get(`/api/rutinas/${id}`);
      const container = document.getElementById('detalle-rutina') || document.querySelector('.detalle-rutina');
      
      if (!container) return;
      
      let html = `<h3>${window.api.escapeHtml(rutina.nombre)}</h3>`;
      
      if (rutina.ejercicios && rutina.ejercicios.length > 0) {
        html += '<table><thead><tr><th>Orden</th><th>Ejercicio</th><th>Series</th><th>Repeticiones</th><th>Acciones</th></tr></thead><tbody>';
        rutina.ejercicios.forEach(ej => {
          html += `<tr>
            <td>${ej.orden}</td>
            <td>${window.api.escapeHtml(ej.nombre)}</td>
            <td>${ej.series}</td>
            <td>${ej.repeticiones}</td>
            <td>
              <button onclick="subirEjercicio(${rutina.id_rutina}, ${ej.id_ejercicio})">↑</button>
              <button onclick="bajarEjercicio(${rutina.id_rutina}, ${ej.id_ejercicio})">↓</button>
              <button onclick="quitarEjercicio(${rutina.id_rutina}, ${ej.id_ejercicio})">X</button>
            </td>
          </tr>`;
        });
        html += '</tbody></table>';
      } else {
        html += '<p>No hay ejercicios en esta rutina</p>';
      }
      
      container.innerHTML = html;
    } catch (error) {
      console.error('Error cargando rutina:', error);
    }
  }
  
  // Form crear rutina
  const formCrear = document.getElementById('form-crear-rutina');
  if (formCrear) {
    formCrear.addEventListener('submit', async (e) => {
      e.preventDefault();
      const formData = new FormData(formCrear);
      const data = Object.fromEntries(formData);
      
      try {
        await window.api.post('/api/rutinas', data);
        alert('Rutina creada');
        formCrear.reset();
        cargarRutinas();
      } catch (error) {
        alert('Error: ' + error.message);
      }
    });
  }
  
  // Form agregar ejercicio
  const formAgregar = document.getElementById('form-agregar-ejercicio');
  if (formAgregar) {
    formAgregar.addEventListener('submit', async (e) => {
      e.preventDefault();
      const formData = new FormData(formAgregar);
      const data = Object.fromEntries(formData);
      
      try {
        await window.api.post('/api/rutinas/ejercicio/agregar', data);
        alert('Ejercicio agregado');
        formAgregar.reset();
        if (idRutina) cargarDetalleRutina(idRutina);
      } catch (error) {
        alert('Error: ' + error.message);
      }
    });
  }
  
  window.subirEjercicio = async (idRutina, idEjercicio) => {
    try {
      await window.api.post('/api/rutinas/ejercicio/subir', { id_rutina: idRutina, id_ejercicio: idEjercicio });
      cargarDetalleRutina(idRutina);
    } catch (error) {
      alert('Error: ' + error.message);
    }
  };
  
  window.bajarEjercicio = async (idRutina, idEjercicio) => {
    try {
      await window.api.post('/api/rutinas/ejercicio/bajar', { id_rutina: idRutina, id_ejercicio: idEjercicio });
      cargarDetalleRutina(idRutina);
    } catch (error) {
      alert('Error: ' + error.message);
    }
  };
  
  window.quitarEjercicio = async (idRutina, idEjercicio) => {
    if (!confirm('¿Quitar este ejercicio?')) return;
    try {
      await window.api.post('/api/rutinas/ejercicio/quitar', { id_rutina: idRutina, id_ejercicio: idEjercicio });
      cargarDetalleRutina(idRutina);
    } catch (error) {
      alert('Error: ' + error.message);
    }
  };
})();
