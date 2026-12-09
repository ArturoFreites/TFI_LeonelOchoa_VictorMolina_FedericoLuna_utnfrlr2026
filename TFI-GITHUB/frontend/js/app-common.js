/**
 * Lógica común de la aplicación
 * - Carga el usuario actual
 * - Construye el menú/navegación
 * - Funciones de utilidad
 */

(function () {
  let usuarioActual = null;

  /**
   * Carga el usuario actual desde /api/yo
   */
  async function cargarUsuarioActual() {
    try {
      const data = await window.api.get('/api/yo');
      usuarioActual = data.user;
      return usuarioActual;
    } catch (error) {
      // Si falla, redirigir a login (api.js ya lo hace en 401)
      return null;
    }
  }

  /**
   * Obtiene el usuario actual (desde cache)
   */
  function getUsuarioActual() {
    return usuarioActual;
  }

  /**
   * Verifica que el usuario tenga el rol esperado
   */
  function verificarRol(rolEsperado) {
    if (!usuarioActual) {
      window.location.href = '/ingreso.html';
      return false;
    }
    if (usuarioActual.rol !== rolEsperado) {
      window.location.href = `/${usuarioActual.rol}/menu.html`;
      return false;
    }
    return true;
  }

  /**
   * Renderiza el nombre del usuario en el encabezado
   */
  function renderizarNombreUsuario() {
    if (!usuarioActual) return;

    const nombreElemento = document.querySelector('header p');
    if (nombreElemento) {
      const rolCapitalizado = usuarioActual.rol.charAt(0).toUpperCase() + usuarioActual.rol.slice(1);
      nombreElemento.textContent = `${rolCapitalizado}: ${usuarioActual.nombre}`;
    }
  }

  /**
   * Maneja el logout
   */
  async function salir() {
    try {
      await window.api.post('/api/auth/logout', {});
      window.location.href = '/ingreso.html';
    } catch (error) {
      console.error('Error al salir:', error);
      window.location.href = '/ingreso.html';
    }
  }

  /**
   * Inicializa la aplicación en cada página
   */
  async function init(rolEsperado) {
    await cargarUsuarioActual();
    if (rolEsperado && !verificarRol(rolEsperado)) {
      return false;
    }
    renderizarNombreUsuario();

    // Agregar listener al botón de salir si existe
    const btnSalir = document.getElementById('btn-salir');
    if (btnSalir) {
      btnSalir.addEventListener('click', (e) => {
        e.preventDefault();
        salir();
      });
    }

    return true;
  }

  /**
   * Formatea un monto en pesos argentinos
   */
  function formatearPesos(monto) {
    return (Math.round(Number(monto) * 100) / 100).toFixed(2);
  }

  function activarAtlasTablas() {
    if (document.querySelector('script[data-atlas-tablas]')) return;
    const s = document.createElement('script');
    s.src = '/js/atlas-tablas.js';
    s.setAttribute('data-atlas-tablas', '1');
    document.body.appendChild(s);
  }

  function tipoDeTurno(tipo) {
    if (tipo === 'libre') return 'Libre';
    if (tipo === 'con entrenador') return 'Con entrenador';
    return tipo || '';
  }

  /**
   * Formatea una fecha
   */
  function formatearFecha(fecha) {
    if (!fecha) return '';
    const d = new Date(fecha);
    return d.toLocaleDateString('es-AR');
  }

  /**
   * Formatea una hora
   */
  function formatearHora(hora) {
    if (!hora) return '';
    return hora.substring(0, 5); // HH:MM
  }

  // Exportar
  window.app = {
    init,
    getUsuarioActual,
    cargarUsuarioActual,
    verificarRol,
    salir,
    formatearPesos,
    formatearFecha,
    formatearHora,
    activarAtlasTablas,
    tipoDeTurno,
  };
})();
