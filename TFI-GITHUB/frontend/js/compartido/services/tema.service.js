/* Persistencia del tema de color en el navegador */
window.Atlas = window.Atlas || {};
Atlas.TemaService = {
  CLAVE: 'atlas-tema',
  temas: ['original', 'claro', 'oscuro', 'alto'],
  nombres: {
    original: 'Original',
    claro: 'Claro',
    oscuro: 'Oscuro',
    alto: 'Alto contraste'
  },
  leer: function () {
    try {
      var t = localStorage.getItem(this.CLAVE) || 'original';
      if (this.temas.indexOf(t) === -1) return 'original';
      return t;
    } catch (e) {
      return 'original';
    }
  },
  guardar: function (tema) {
    if (this.temas.indexOf(tema) === -1) tema = 'original';
    try {
      localStorage.setItem(this.CLAVE, tema);
    } catch (e) {}
    return tema;
  }
};