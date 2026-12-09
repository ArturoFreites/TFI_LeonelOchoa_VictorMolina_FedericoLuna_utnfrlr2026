/**
 * Menú principal del administrador
 */

(async function () {
  // Verificar rol
  const iniciado = await window.app.init('administrador');
  if (!iniciado) return;

  // Cargar resumen del mes
  cargarResumen();

  // Cargar conversaciones
  cargarConversaciones();
})();

async function cargarResumen() {
  try {
    const hoy = new Date();
    const mes = `${hoy.getFullYear()}-${String(hoy.getMonth() + 1).padStart(2, '0')}`;
    const data = await window.api.get(`/api/movimientos/resumen?mes=${mes}`);

    document.getElementById('cobrado').textContent = window.app.formatearPesos(data.cobrado);
    document.getElementById('esperado').textContent = window.app.formatearPesos(data.esperado);
    document.getElementById('resumen-cargando').style.display = 'none';
    document.getElementById('resumen-contenido').style.display = 'block';
  } catch (error) {
    document.getElementById('resumen-cargando').textContent = 'Error al cargar resumen';
  }
}

async function cargarConversaciones() {
  try {
    const data = await window.api.get('/api/mensajes');
    const container = document.getElementById('conversaciones');

    if (!data.conversaciones || data.conversaciones.length === 0) {
      container.innerHTML = '<p>No hay conversaciones</p>';
      return;
    }

    let html = '<ul>';
    for (const conv of data.conversaciones) {
      html += `<li><a href="#chat-${conv.id_otro_usuario}">${window.api.escapeHtml(conv.nombre_otro_usuario)}</a></li>`;
    }
    html += '</ul>';
    container.innerHTML = html;
  } catch (error) {
    document.getElementById('conversaciones').innerHTML = '<p>Error al cargar conversaciones</p>';
  }
}
