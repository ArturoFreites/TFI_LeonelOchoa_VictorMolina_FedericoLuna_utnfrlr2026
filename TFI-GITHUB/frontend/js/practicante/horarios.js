(async function() {
  const user = await window.app.init('practicante');
  if (!user) return;
  
  const urlParams = new URLSearchParams(window.location.search);
  const diaParam = urlParams.get('dia');
  const avisoParam = urlParams.get('aviso');
  const confirmarBajaParam = urlParams.get('confirmar_baja');
  
  let diaActual = diaParam || diaDeHoy();
  
  const avisos = {
    solicitado: 'La solicitud quedó pendiente.',
    pedidos: 'Quedaron pendientes.',
    parcial: 'Algunas horas quedaron pendientes.',
    elegi: 'Elegí un horario.',
    duplicado: 'Ya tenés una solicitud pendiente o aceptada para este turno.',
    ocupado: 'Esa hora ya la tenés.',
    invalido: 'El turno seleccionado no es válido.',
    sin_cuota: 'Falta la cuota de este mes.',
    inactivo: 'La ficha está inactiva.',
    recuperado: 'Quedó para hoy a esa hora.',
    sin_lugar: 'Ese horario ya no tiene lugar.',
    sin_tarde: 'No hay un horario más tarde.',
    ocupada: 'Esa hora ya la tenés.',
    ya_hoy: 'Ese horario de hoy ya fue cambiado.',
    baja_pedida: 'La baja quedó pedida.',
    baja_ya: 'Esa baja ya estaba pedida.',
    sin_aceptada: 'Ese turno no está aceptado.'
  };
  
  if (avisoParam && avisos[avisoParam]) {
    document.getElementById('aviso').textContent = avisos[avisoParam];
  }
  
  await cargarHoy();
  await cargarTurnos();
  await cargarSolicitudes();
  
  if (confirmarBajaParam) {
    await mostrarConfirmacionBaja(Number(confirmarBajaParam));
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
  
  function tipoDeTurno(tipo) {
    if (tipo === 'libre') return 'Libre';
    if (tipo === 'con entrenador') return 'Con entrenador';
    return window.api.escapeHtml(tipo);
  }
  
  async function cargarHoy() {
    const hoyEl = document.getElementById('hoy');
    if (!hoyEl) return;
    try {
      const data = await window.api.get('/api/tablero/practicante');
      const hoy = data.hoy || [];
      const esc = window.api.escapeHtml;
      if (hoy.length === 0) {
        hoyEl.innerHTML = '<p>Hoy no te toca un horario.</p>';
        return;
      }
      let html = '';
      for (const fijo of hoy) {
        if (fijo.recuperado) {
          html += '<p>' + esc(fijo.hora) + ' pasa a las ' + esc(fijo.recuperado.hora) + '. ' + esc(fijo.recuperado.motivo) + '</p>';
          continue;
        }
        const opciones = fijo.opciones || [];
        if (opciones.length === 0) {
          html += '<p>' + esc(fijo.hora) + '. No hay un horario más tarde.</p>';
          continue;
        }
        let opts = '';
        for (const fila of opciones) {
          opts += '<option value="' + fila.id_turno + '">' + esc(fila.hora) + '</option>';
        }
        html +=
          '<form class="form-recuperar">' +
          '<input type="hidden" name="id_turno" value="' + fijo.id_turno + '">' +
          '<p>' + esc(fijo.hora) + '. ' + esc(fijo.entrenador) + '</p>' +
          '<p><label for="motivo-' + fijo.id_turno + '">Motivo</label>' +
          '<input id="motivo-' + fijo.id_turno + '" name="motivo" type="text" maxlength="255" required></p>' +
          '<p><label for="hora-' + fijo.id_turno + '">Horario</label>' +
          '<select id="hora-' + fijo.id_turno + '" name="id_turno_recuperacion">' + opts + '</select></p>' +
          '<button type="submit">Recuperar</button></form>';
      }
      hoyEl.innerHTML = html;
      hoyEl.querySelectorAll('.form-recuperar').forEach((form) => {
        form.addEventListener('submit', async (e) => {
          e.preventDefault();
          const cuerpo = Object.fromEntries(new FormData(form));
          try {
            await window.api.post('/api/solicitudes/recuperar', cuerpo);
            window.location.href = 'horarios.html?aviso=recuperado';
          } catch (error) {
            document.getElementById('aviso').textContent = error.message;
          }
        });
      });
    } catch (error) {
      hoyEl.innerHTML = '<p>Hoy no te toca un horario.</p>';
    }
  }

  async function cargarTurnos() {
    try {
      const data = await window.api.get('/api/solicitudes/turnos-disponibles');
      const turnos = data.turnos || [];
      
      renderizarCalendario(turnos);
    } catch (error) {
      console.error('Error cargando turnos:', error);
      document.getElementById('semana').innerHTML = '<p>Error al cargar turnos</p>';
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
    
    const grupos = new Map();
    let hayLibre = false;
    
    for (const fila of turnos) {
      if (fila.dia !== diaActual) continue;
      const clave = String(fila.hora).slice(0, 2);
      if (!grupos.has(clave)) grupos.set(clave, []);
      grupos.get(clave).push(fila);
    }
    
    let horasHtml = '<div class="dia-horas">';
    for (let hora = 0; hora < 24; hora++) {
      const marca = String(hora).padStart(2, '0');
      const lista = grupos.get(marca) || [];
      horasHtml += '<div class="hora-fila"><div class="hora-marca">' + marca + ':00</div><div class="hora-opciones">';
      
      if (lista.length === 0) {
        horasHtml += '<p class="hora-vacia">Sin horario</p>';
      } else {
        for (const fila of lista) {
          const detalle = `${window.api.escapeHtml(fila.hora)} · ${tipoDeTurno(fila.tipo)} · ${Number(fila.lugares)}`;
          
          if (Number(fila.solicitado)) {
            horasHtml += `<p class="hora-pedida">${window.api.escapeHtml(fila.entrenador)}<span>${detalle} · Ya pedido</span></p>`;
          } else if (Number(fila.ocupado)) {
            horasHtml += `<p class="hora-tomada">${window.api.escapeHtml(fila.entrenador)}<span>${detalle} · Ya tenés esta hora</span></p>`;
          } else {
            hayLibre = true;
            horasHtml += `<label class="hora-libre">
              <input type="checkbox" name="id_turno" value="${fila.id_turno}">
              <span>${window.api.escapeHtml(fila.entrenador)}</span>
              <span>${detalle}</span>
            </label>`;
          }
        }
      }
      horasHtml += '</div></div>';
    }
    horasHtml += '</div>';
    
    if (!hayLibre) {
      document.getElementById('semana').innerHTML = diasHtml + '<p>Elegí el día y mirá las horas.</p>' + horasHtml;
    } else {
      const formHtml = `
        <form method="post" id="form-horarios">
          <input type="hidden" name="dia" value="${window.api.escapeHtml(diaActual)}">
          ${horasHtml}
          <p class="pedir-semana"><button type="submit">Pedir</button></p>
        </form>`;
      document.getElementById('semana').innerHTML = diasHtml + '<p>Marcá los horarios de este día y pedilos.</p>' + formHtml;
      
      document.getElementById('form-horarios').addEventListener('submit', pedirHorarios);
    }
  }
  
  async function pedirHorarios(e) {
    e.preventDefault();
    const formData = new FormData(e.target);
    const dia = formData.get('dia');
    const turnos = formData.getAll('id_turno').map(Number).filter(id => id > 0);
    
    if (turnos.length === 0) {
      window.location.href = `?dia=${encodeURIComponent(dia)}&aviso=elegi`;
      return;
    }
    
    try {
      const result = await window.api.post('/api/solicitudes', { turnos });
      const aviso = result.parcial ? 'parcial' : (turnos.length > 1 ? 'pedidos' : 'solicitado');
      window.location.href = `?dia=${encodeURIComponent(dia)}&aviso=${aviso}`;
    } catch (error) {
      alert('Error: ' + error.message);
    }
  }
  
  async function cargarSolicitudes() {
    try {
      const data = await window.api.get('/api/solicitudes/practicante');
      const solicitudes = data.solicitudes || [];
      const tbody = document.getElementById('lista-pedidos');
      
      if (solicitudes.length === 0) {
        tbody.innerHTML = '<tr><td colspan="5">No hay solicitudes realizadas.</td></tr>';
        return;
      }
      
      let html = '';
      for (const s of solicitudes) {
        let estadoTexto = s.estado;
        if (s.estado === 'baja_pedida') estadoTexto = 'baja pedida';
        
        let bajaHtml = '';
        if (s.estado === 'aceptada') {
          bajaHtml = `<form method="get">
            <input type="hidden" name="dia" value="${window.api.escapeHtml(s.dia || diaActual)}">
            <input type="hidden" name="confirmar_baja" value="${s.id_solicitud}">
            <button type="submit">Pedir baja</button>
          </form>`;
        } else if (s.estado === 'baja_pedida') {
          bajaHtml = 'Esperando';
        }
        
        html += `<tr>
          <td>${window.api.escapeHtml(s.dia || '-')}</td>
          <td>${window.api.escapeHtml(s.hora || '-')}</td>
          <td>${window.api.escapeHtml(s.entrenador || '')}</td>
          <td>${window.api.escapeHtml(estadoTexto)}</td>
          <td>${bajaHtml}</td>
        </tr>`;
      }
      tbody.innerHTML = html;
    } catch (error) {
      console.error('Error cargando solicitudes:', error);
      document.getElementById('lista-pedidos').innerHTML = '<tr><td colspan="5">Error al cargar solicitudes</td></tr>';
    }
  }
  
  async function mostrarConfirmacionBaja(idSolicitud) {
    try {
      const data = await window.api.get('/api/solicitudes/practicante');
      const solicitud = data.solicitudes.find(s => s.id_solicitud === idSolicitud && s.estado === 'aceptada');
      
      if (!solicitud) return;
      
      const html = `<p>¿Pedís la baja de ${window.api.escapeHtml(solicitud.dia)} ${window.api.escapeHtml(solicitud.hora)}?</p>
        <form method="post" id="form-confirmar-baja">
          <input type="hidden" name="id_solicitud" value="${solicitud.id_solicitud}">
          <input type="hidden" name="dia" value="${window.api.escapeHtml(solicitud.dia || diaActual)}">
          <button type="submit">Confirmar</button>
        </form>
        <form method="get">
          <input type="hidden" name="dia" value="${window.api.escapeHtml(solicitud.dia || diaActual)}">
          <button type="submit">Volver</button>
        </form>`;
      
      document.getElementById('confirmar-baja').innerHTML = html;
      
      document.getElementById('form-confirmar-baja').addEventListener('submit', async (e) => {
        e.preventDefault();
        const formData = new FormData(e.target);
        const idSol = Number(formData.get('id_solicitud'));
        const dia = formData.get('dia');
        
        try {
          await window.api.post('/api/solicitudes/pedir-baja', { id_solicitud: idSol });
          window.location.href = `?dia=${encodeURIComponent(dia)}&aviso=baja_pedida`;
        } catch (error) {
          alert('Error: ' + error.message);
        }
      });
    } catch (error) {
      console.error('Error:', error);
    }
  }
})();
