/**
 * Helper para convertir formularios clásicos a API REST
 * Intercepta todos los forms y los convierte a fetch sin reload
 */

(function () {
  /**
   * Convierte un form a envío por API
   */
  function setupForm(form) {
    const action = form.getAttribute('action') || form.getAttribute('data-api');
    const method = (form.getAttribute('method') || 'POST').toUpperCase();

    if (!action) return; // Sin action, no hacer nada

    form.addEventListener('submit', async (e) => {
      e.preventDefault();

      // Recopilar datos del formulario
      const formData = new FormData(form);
      const data = {};
      for (const [key, value] of formData.entries()) {
        data[key] = value;
      }

      // Buscar contenedor de mensaje
      const aviso = form.querySelector('[id*="aviso"], .mensaje, .error-message') || 
                    document.getElementById('aviso') ||
                    document.querySelector('[id*="mensaje"]');

      if (aviso) {
        aviso.textContent = '';
        aviso.classList.remove('error', 'success');
      }

      try {
        let result;
        if (method === 'GET') {
          const params = new URLSearchParams(data).toString();
          result = await window.api.get(`${action}?${params}`);
        } else if (method === 'POST') {
          result = await window.api.post(action, data);
        } else if (method === 'PUT') {
          result = await window.api.put(action, data);
        } else if (method === 'DELETE') {
          result = await window.api.delete(action);
        }

        // Mostrar éxito
        if (aviso) {
          aviso.textContent = result.message || 'Guardado exitosamente';
          aviso.classList.add('success');
        }

        // Si hay redirección en la respuesta
        if (result.redirect) {
          window.location.href = result.redirect;
        }

        // Resetear formulario si fue exitoso
        if (result.success) {
          form.reset();
        }

        // Disparar evento custom para que la página pueda reaccionar
        form.dispatchEvent(new CustomEvent('form-success', { detail: result }));

      } catch (error) {
        if (aviso) {
          aviso.textContent = error.message || 'Error al procesar la solicitud';
          aviso.classList.add('error');
        }
      }
    });
  }

  /**
   * Inicializa todos los formularios de la página
   */
  function initAllForms() {
    const forms = document.querySelectorAll('form[action], form[data-api]');
    forms.forEach(setupForm);
  }

  // Auto-inicializar cuando el DOM esté listo
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initAllForms);
  } else {
    initAllForms();
  }

  // Exportar para uso manual si es necesario
  window.formHelper = {
    setup: setupForm,
    initAll: initAllForms,
  };
})();
