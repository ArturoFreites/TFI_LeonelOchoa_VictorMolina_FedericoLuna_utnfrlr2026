(async function() {
  await window.app.init('administrador');
  
  const formCobro = document.getElementById('form-cobro');
  const selectPracticante = document.getElementById('id_practicante');
  
  // Cargar practicantes
  async function cargarPracticantes() {
    try {
      const data = await window.api.get('/api/practicantes');
      selectPracticante.innerHTML = '<option value="">Elegir practicante</option>';
      data.practicantes.forEach(p => {
        selectPracticante.innerHTML += `<option value="${p.id_practicante}">${window.api.escapeHtml(p.nombre)}</option>`;
      });
      window.app.activarAtlasTablas();
    } catch (error) {
      console.error('Error cargando practicantes:', error);
    }
  }
  
  cargarPracticantes();
  
  // Cargar resumen del mes
  async function cargarResumen() {
    const inputMes = document.getElementById('mes');
    if (!inputMes) return;
    
    if (!inputMes.value) {
      const hoy = new Date();
      inputMes.value = hoy.getFullYear() + '-' + String(hoy.getMonth() + 1).padStart(2, '0');
    }
    const mes = inputMes.value;
    
    try {
      const data = await window.api.get(`/api/movimientos/resumen?mes=${mes}`);
      
      const cobradoEl = document.getElementById('cobros');
      const esperadoEl = document.getElementById('esperado');
      
      if (cobradoEl) cobradoEl.textContent = window.app.formatearPesos(data.cobrado);
      if (esperadoEl) esperadoEl.textContent = window.app.formatearPesos(data.esperado);
    } catch (error) {
      console.error('Error cargando resumen:', error);
    }
  }
  
  if (document.getElementById('mes')) {
    cargarResumen();
    document.getElementById('mes').addEventListener('change', cargarResumen);
  }
  
  // Manejar submit cobro
  if (formCobro) {
    formCobro.addEventListener('submit', async (e) => {
      e.preventDefault();
      const formData = new FormData(formCobro);
      const data = Object.fromEntries(formData);
      const aviso = document.getElementById('aviso');
      
      try {
        await window.api.post('/api/movimientos/cobro', data);
        aviso.textContent = 'Quedó guardado.';
        aviso.classList.remove('error');
        formCobro.reset();
        cargarResumen();
      } catch (error) {
        aviso.textContent = error.message;
        aviso.classList.add('error');
      }
    });
  }
})();
