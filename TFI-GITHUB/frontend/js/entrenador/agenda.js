(async function() {
  await window.app.init('entrenador');
  
  const urlParams = new URLSearchParams(window.location.search);
  const diaParam = urlParams.get('dia');
  const avisoParam = urlParams.get('aviso');
  const sacarParam = urlParams.get('sacar');
  const sacarHorasParam = urlParams.getAll('sacar_hora');
  
  let diaActual = diaParam || diaDeHoy();
  
  const avisos = {
    sacado: 'Quedó sacado.',
    falta: 'Ese horario no está.',
    guardado: 'Quedó guardado.',
    parcial: 'Quedó guardado. Algunas horas ya estaban.',
    duplicado: 'Esas horas ya están en tu agenda.',
    elegi: 'Elegí al menos una hora.',
    invalido: 'Faltan día, horario, cupo o tipo.'
  };
  
  if (avisoParam && avisos[avisoParam]) {
    document.getElementById('aviso').textContent = avisos[avisoParam];
  }
  
  await cargarAgenda();
  
  if (sacarParam === '1' && sacarHorasParam.length > 0) {
    mostrarConfirmacionSacar(sacarHorasParam);
  }
  
  function diaDeHoy() {
    const dias = ['domingo', 'lunes', 'martes', 'miercoles', 'jueves', 'viernes', 'sabado'];
    return dias[new Date().getDay()];
  }
  
  function diasDeLaSemana() {
    return [
      ['lunes', 'Lunes'],
      ['martes', 'Martes'],
      ['miercoles', 'Miércoles'],
      ['jueves', 'Jueves'],
      ['viernes', 'Viernes'],
      ['sabado', 'Sábado'],
      ['domingo', 'Domingo']
    ];
  }
  
  async function cargarAgenda() {
    try {
      const data = await window.api.get('/api/agenda');
      const turnos = data.turnos || [];
      
      renderizarCalendario(turnos);
    } catch (error) {
      console.error('Error cargando agenda:', error);
      document.getElementById('semana').innerHTML = '<p>Error al cargar la agenda</p>';
    }
  }
  
  function renderizarCalendario(turnos) {
    const dias = diasDeLaSemana();
    
    let diasHtml = '<nav class="dias" aria-label="Días de la semana">';
    for (const [clave, nombre] of dias) {
      const clase = clave === diaActual ? ' class="dia-elegido"' : '';
      diasHtml += `<a href="?dia=${clave}"${clase}>${window.api.escapeHtml(nombre)}</a>`;
    }
    diasHtml += '</nav>';
    
    const porHora = new Map();
    for (const fila of turnos) {
      if (fila.dia !== diaActual) continue;
      const horaStr = String(fila.hora).slice(0, 5);
      porHora.set(horaStr, fila);
    }
    
    let horasHtml = '<div class="dia-horas">';
    for (let hora = 0; hora < 24; hora++) {
      const marca = String(hora).padStart(2, '0') + ':00';
      const fila = porHora.get(marca);
      horasHtml += '<div class="hora-fila"><div class="hora-marca">' + marca + '</div><div class="hora-opciones">';
      
      if (!fila) {
        horasHtml += `<label class="hora-libre">
          <input type="checkbox" name="hora" value="${marca}">
          <span>Sin turno</span></label>`;
      } else {
        const aceptadas = Number(fila.aceptadas) || 0;
        const cupo = Number(fila.cupo) || 0;
        const lugares = Math.max(cupo - aceptadas, 0);
        const tipoTexto = fila.tipo === 'libre' ? 'Libre' : (fila.tipo === 'con entrenador' ? 'Con entrenador' : window.api.escapeHtml(fila.tipo));
        
        horasHtml += `<label class="hora-en-agenda">
          <input type="checkbox" name="sacar_hora" value="${marca}">
          <span>${tipoTexto}</span>
          <span>Cupo ${cupo} · ${aceptadas} · ${lugares}</span></label>`;
      }
      horasHtml += '</div></div>';
    }
    horasHtml += '</div>';
    
    const formHtml = `
      <form method="post" id="form-agenda">
        <input type="hidden" name="dia" value="${window.api.escapeHtml(diaActual)}">
        <div class="agenda-campos">
          <p><label for="cupo">Cupo</label>
          <input id="cupo" name="cupo" type="number" min="1" value="1" required></p>
          <p><label for="tipo">Tipo</label>
          <select id="tipo" name="tipo" required>
            <option value="libre">libre</option>
            <option value="con entrenador">con entrenador</option>
          </select></p>
        </div>
        ${horasHtml}
        <div class="agenda-acciones">
          <button type="submit">Guardar</button>
          <button type="button" id="btn-quitar">Quitar</button>
        </div>
      </form>`;
    
    document.getElementById('semana').innerHTML = diasHtml + formHtml;
    
    document.getElementById('form-agenda').addEventListener('submit', guardarTurnos);
    document.getElementById('btn-quitar').addEventListener('click', prepararQuitar);
  }
  
  async function guardarTurnos(e) {
    e.preventDefault();
    const formData = new FormData(e.target);
    const dia = formData.get('dia');
    const cupo = Number(formData.get('cupo'));
    const tipo = formData.get('tipo');
    const horas = formData.getAll('hora').filter(h => h);
    
    if (horas.length === 0) {
      window.location.href = `?dia=${encodeURIComponent(dia)}&aviso=elegi`;
      return;
    }
    
    if (!Number.isInteger(cupo) || cupo < 1 || (tipo !== 'libre' && tipo !== 'con entrenador')) {
      window.location.href = `?dia=${encodeURIComponent(dia)}&aviso=invalido`;
      return;
    }
    
    try {
      await window.api.post('/api/agenda', { dia, horas, cupo, tipo });
      window.location.href = `?dia=${encodeURIComponent(dia)}&aviso=guardado`;
    } catch (error) {
      alert('Error: ' + error.message);
    }
  }
  
  function prepararQuitar() {
    const formData = new FormData(document.getElementById('form-agenda'));
    const dia = formData.get('dia');
    const sacarHoras = formData.getAll('sacar_hora').filter(h => h);
    
    if (sacarHoras.length === 0) {
      window.location.href = `?dia=${encodeURIComponent(dia)}&aviso=elegi`;
      return;
    }
    
    let url = `?sacar=1&dia=${encodeURIComponent(dia)}`;
    sacarHoras.forEach(h => {
      url += `&sacar_hora=${encodeURIComponent(h)}`;
    });
    window.location.href = url + '#confirmar-sacar';
  }
  
  function mostrarConfirmacionSacar(horas) {
    const fraseHoras = horas.length === 1 
      ? `la hora ${horas[0]}` 
      : `las horas ${horas.join(', ')}`;
    
    let html = `<div class="confirmar-accion">
      <p>¿Quitás ${fraseHoras} del ${diaActual}?</p>
      <div class="agenda-acciones">
        <form method="post" id="form-confirmar-sacar">
          <input type="hidden" name="confirmar" value="si">
          <input type="hidden" name="dia" value="${window.api.escapeHtml(diaActual)}">`;
    
    horas.forEach(h => {
      html += `<input type="hidden" name="sacar_hora" value="${window.api.escapeHtml(h)}">`;
    });
    
    html += `<button type="submit">Confirmar</button>
        </form>
        <form method="get">
          <input type="hidden" name="dia" value="${window.api.escapeHtml(diaActual)}">
          <button type="submit">Volver</button>
        </form>
      </div>
    </div>`;
    
    document.getElementById('confirmar-sacar').innerHTML = html;
    
    document.getElementById('form-confirmar-sacar').addEventListener('submit', async (e) => {
      e.preventDefault();
      const formData = new FormData(e.target);
      const dia = formData.get('dia');
      const sacarHoras = formData.getAll('sacar_hora');
      
      try {
        await window.api.post('/api/agenda/eliminar', { dia, horas: sacarHoras });
        window.location.href = `?dia=${encodeURIComponent(dia)}&aviso=sacado`;
      } catch (error) {
        alert('Error: ' + error.message);
      }
    });
  }
})();
