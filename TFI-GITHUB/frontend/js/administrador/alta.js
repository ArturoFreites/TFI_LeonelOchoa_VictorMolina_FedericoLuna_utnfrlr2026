(async function () {
  await window.app.init('administrador');

  const form = document.querySelector('form');
  const rolSelect = document.getElementById('rol');
  const camposPracticante = document.getElementById('campos-practicante');
  const entrenadorSelect = document.getElementById('id_entrenador');
  const aviso = document.getElementById('aviso');
  const params = new URLSearchParams(window.location.search);
  const rolPedido = params.get('rol') || '';

  if (rolPedido === 'administrador' || rolPedido === 'entrenador' || rolPedido === 'practicante') {
    rolSelect.value = rolPedido;
  }

  const avisos = {
    guardado: 'Quedó guardado.',
    falta: 'Faltan nombre, correo o contraseña.',
    tipo: 'Elegí el tipo.',
    estado: 'El estado tiene que ser activo o inactivo.',
    entrenador: 'Elegí un entrenador.',
    sin_entrenador: 'Ese entrenador no está.',
    correo: 'Ese correo ya está usado.',
    sin_lista: 'No hay entrenadores para elegir.',
  };
  if (avisos[params.get('aviso')]) aviso.textContent = avisos[params.get('aviso')];

  let entrenadores = [];
  try {
    const data = await window.api.get('/api/usuarios/entrenadores');
    entrenadores = data.entrenadores || [];
    entrenadorSelect.innerHTML = '<option value="">Elegir entrenador</option>';
    for (const fila of entrenadores) {
      entrenadorSelect.innerHTML +=
        '<option value="' + fila.id_entrenador + '">' + window.api.escapeHtml(fila.nombre) + '</option>';
    }
  } catch (error) {
    entrenadores = [];
  }

  function aplicarRol() {
    const esPracticante = rolSelect.value === 'practicante';
    camposPracticante.hidden = !esPracticante;
    const campos = camposPracticante.querySelectorAll('select');
    for (let i = 0; i < campos.length; i += 1) {
      campos[i].required = esPracticante;
      campos[i].disabled = !esPracticante;
    }
    if (esPracticante && entrenadores.length === 0 && aviso.textContent === '') {
      aviso.textContent = avisos.sin_lista;
    }
  }
  rolSelect.addEventListener('change', aplicarRol);
  aplicarRol();

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(form));
    try {
      await window.api.post('/api/usuarios', data);
      window.location.href = 'alta.html?aviso=guardado&rol=' + encodeURIComponent(data.rol || '');
    } catch (error) {
      aviso.textContent = error.message;
    }
  });
})();
