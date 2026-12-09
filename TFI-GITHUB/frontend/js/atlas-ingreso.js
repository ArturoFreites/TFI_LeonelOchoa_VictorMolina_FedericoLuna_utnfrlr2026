/**
 * Lógica de ingreso (login)
 */

(function () {
  const form = document.getElementById('form-ingreso');
  const aviso = document.getElementById('aviso');
  const usuarioInput = document.getElementById('usuario');
  const contrasenaInput = document.getElementById('contrasena');

  if (!form) return;

  form.addEventListener('submit', async (e) => {
    e.preventDefault();

    const usuario = usuarioInput.value.trim();
    const contrasena = contrasenaInput.value;

    if (!usuario || !contrasena) {
      aviso.textContent = 'Completar usuario y contraseña';
      aviso.classList.add('error');
      return;
    }

    // Limpiar mensaje
    aviso.textContent = '';
    aviso.classList.remove('error');

    try {
      const data = await window.api.post('/api/auth/login', {
        usuario,
        contrasena,
      });

      if (data.success && data.user) {
        // Redirigir al menú según el rol
        const rol = data.user.rol;
        window.location.href = `/${rol}/menu.html`;
      } else {
        aviso.textContent = 'Error al iniciar sesión';
        aviso.classList.add('error');
      }
    } catch (error) {
      aviso.textContent = error.message || 'Error al iniciar sesión';
      aviso.classList.add('error');
    }
  });
})();
