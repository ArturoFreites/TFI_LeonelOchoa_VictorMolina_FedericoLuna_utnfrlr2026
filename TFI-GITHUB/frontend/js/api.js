/**
 * Helper de API: manejo centralizado de fetch con JSON, errores y redirección en 401
 */

/**
 * Realiza una petición a la API
 * @param {string} url - URL del endpoint (ej: '/api/auth/login')
 * @param {object} options - Opciones de fetch
 * @returns {Promise<object>} Respuesta parseada como JSON
 */
async function apiFetch(url, options = {}) {
  const defaultOptions = {
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
    credentials: 'same-origin', // Incluir cookies de sesión
  };

  const finalOptions = { ...defaultOptions, ...options };

  try {
    const response = await fetch(url, finalOptions);

    // Si es 401, redirigir a login
    if (response.status === 401) {
      window.location.href = '/ingreso.html';
      throw new Error('No autenticado');
    }

    // Parsear JSON
    const data = await response.json();

    // Si la respuesta no es OK, lanzar error con el mensaje del servidor
    if (!response.ok) {
      throw new Error(data.error || `Error ${response.status}`);
    }

    return data;
  } catch (error) {
    // Si es error de red o parsing, relanzar
    if (error.message === 'No autenticado') {
      throw error;
    }
    throw error;
  }
}

/**
 * GET request
 */
async function apiGet(url) {
  return apiFetch(url, { method: 'GET' });
}

/**
 * POST request
 */
async function apiPost(url, body) {
  return apiFetch(url, {
    method: 'POST',
    body: JSON.stringify(body),
  });
}

/**
 * PUT request
 */
async function apiPut(url, body) {
  return apiFetch(url, {
    method: 'PUT',
    body: JSON.stringify(body),
  });
}

/**
 * DELETE request
 */
async function apiDelete(url) {
  return apiFetch(url, { method: 'DELETE' });
}

/**
 * Escapa HTML para prevenir XSS
 */
function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

/**
 * Muestra un mensaje de error en un elemento
 */
function mostrarError(elemento, mensaje) {
  if (typeof elemento === 'string') {
    elemento = document.getElementById(elemento);
  }
  if (elemento) {
    elemento.textContent = mensaje;
    elemento.classList.add('error');
  }
}

/**
 * Muestra un mensaje de éxito en un elemento
 */
function mostrarExito(elemento, mensaje) {
  if (typeof elemento === 'string') {
    elemento = document.getElementById(elemento);
  }
  if (elemento) {
    elemento.textContent = mensaje;
    elemento.classList.remove('error');
  }
}

/**
 * Limpia un mensaje
 */
function limpiarMensaje(elemento) {
  if (typeof elemento === 'string') {
    elemento = document.getElementById(elemento);
  }
  if (elemento) {
    elemento.textContent = '';
    elemento.classList.remove('error');
  }
}

// Exportar (disponible globalmente)
window.api = {
  fetch: apiFetch,
  get: apiGet,
  post: apiPost,
  put: apiPut,
  delete: apiDelete,
  escapeHtml,
  mostrarError,
  mostrarExito,
  limpiarMensaje,
};
