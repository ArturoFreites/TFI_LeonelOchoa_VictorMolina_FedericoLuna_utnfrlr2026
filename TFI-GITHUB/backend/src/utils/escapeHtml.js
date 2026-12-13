/**
 * Escapa caracteres HTML para prevenir XSS
 * @param {string} valor - Texto a escapar
 * @returns {string} Texto escapado
 */
function escapeHtml(valor) {
  return String(valor)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

module.exports = { escapeHtml };
