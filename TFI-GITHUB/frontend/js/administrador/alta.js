(async function() {
  await window.app.init('administrador');
  
  const form = document.querySelector('form');
  const rolSelect = document.getElementById('rol');
  const camposPracticante = document.getElementById('campos-practicante');
  const entrenadorSelect = document.getElementById('id_entrenador');
  
  // Cargar entrenadores
  async function cargarEntrenadores() {
    try {
      const data = await window.api.get('/api/usuarios/entrenadores');
      entrenadorSelect.innerHTML = '<option value="">Elegir entrenador</option>';
      data.entrenadores.forEach(e => {
        entrenadorSelect.innerHTML += `<option value="${e.id_entrenador}">${window.api.escapeHtml(e.nombre)}</option>`;
      });
    } catch (error) {
      console.error('Error cargando entrenadores:', error);
    }
  }
  
  cargarEntrenadores();
  
  // Mostrar campos de practicante si es necesario
  rolSelect.addEventListener('change', () => {
    camposPracticante.hidden = rolSelect.value !== 'practicante';
  });
  
  // Manejar submit
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const formData = new FormData(form);
    const data = Object.fromEntries(formData);
    const aviso = document.getElementById('aviso');
    
    try {
      await window.api.post('/api/usuarios', data);
      aviso.textContent = 'Usuario creado exitosamente';
      aviso.classList.remove('error');
      form.reset();
    } catch (error) {
      aviso.textContent = error.message;
      aviso.classList.add('error');
    }
  });
})();
