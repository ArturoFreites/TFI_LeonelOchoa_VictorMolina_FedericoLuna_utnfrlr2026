(async function() {
  await window.app.init('entrenador');
  
  const urlParams = new URLSearchParams(window.location.search);
  const confirmarParam = Number(urlParams.get('confirmar'));
  const accionParam = urlParams.get('accion') || 'aceptar';
  const avisoParam = urlParams.get('aviso');
  
  const avisos = {
    aceptada: 'Quedó aceptada.',
    rechazada: 'Quedó rechazada.',
    baja_ok: 'Quedó la baja.',
    baja_no: 'La baja no se hizo. Sigue en la clase.',
    dada_baja: 'Quedó fuera de la clase.',
    lleno: 'No hay lugar. El pedido no cambió.',
    ocupada: 'Esa hora ya la tiene.',
    ya: 'Ese pedido ya estaba en ese estado.',
    ajena: 'Ese pedido no es de este entrenador.',
    sin_cuota: 'Falta la cuota de este mes.',
    inactivo: 'La ficha está inactiva.'
  };
  
  if (avisoParam && avisos[avisoParam]) {
    document.getElementById('aviso-cupo').textContent = avisos[avisoParam];
  }
  
  await cargarSolicitudes();
  
  async function cargarSolicitudes() {
    try {
      const data = await window.api.get('/api/solicitudes/entrenador');
      const solicitudes = data.solicitudes || [];
      
      // Agrupar por estado
      const pendientes = solicitudes.filter(s => s.estado === 'pendiente');
      const aceptadas = solicitudes.filter(s => s.estado === 'aceptada');
      const bajasPedidas = solicitudes.filter(s => s.estado === 'baja_pedida');
      
      const ordenDia = ['lunes', 'martes', 'miercoles', 'jueves', 'viernes', 'sabado', 'domingo'];
      aceptadas.sort((a, b) => ordenDia.indexOf(a.dia) - ordenDia.indexOf(b.dia) || String(a.hora).localeCompare(String(b.hora)) || String(a.nombre || a.nombre_practicante).localeCompare(String(b.nombre || b.nombre_practicante), 'es'));
      renderizarPendientes(pendientes);
      renderizarBajas(bajasPedidas);
      renderizarClase(aceptadas);
    } catch (error) {
      console.error('Error cargando solicitudes:', error);
    }
  }
  
  function renderizarPendientes(solicitudes) {
    const tbody = document.getElementById('lista-solicitudes');
    
    if (solicitudes.length === 0) {
      tbody.innerHTML = '<tr><td colspan="3">No hay pedidos.</td></tr>';
      return;
    }
    
    let html = '';
    for (const s of solicitudes) {
      const acciones = generarAcciones(s, [
        { accion: 'aceptar', etiqueta: 'Aceptar', pregunta: '¿Aceptás este pedido?', ruta: '/api/solicitudes/aceptar' },
        { accion: 'rechazar', etiqueta: 'Rechazar', pregunta: '¿Rechazás este pedido?', ruta: '/api/solicitudes/rechazar' }
      ]);
      
      html += `<tr>
        <td>${window.api.escapeHtml(s.nombre_practicante || s.nombre)}</td>
        <td>${window.api.escapeHtml(s.dia)} ${window.api.escapeHtml(s.hora)}</td>
        <td>${acciones}</td>
      </tr>`;
    }
    tbody.innerHTML = html;
  }
  
  function renderizarBajas(solicitudes) {
    const tbody = document.getElementById('lista-bajas');
    
    if (solicitudes.length === 0) {
      tbody.innerHTML = '<tr><td colspan="3">No hay pedidos de baja.</td></tr>';
      return;
    }
    
    let html = '';
    for (const s of solicitudes) {
      const acciones = generarAcciones(s, [
        { accion: 'aceptar_baja', etiqueta: 'Aceptar baja', pregunta: '¿Aceptás la baja de este practicante?', ruta: '/api/solicitudes/aceptar-baja' },
        { accion: 'rechazar_baja', etiqueta: 'Rechazar baja', pregunta: '¿Rechazás la baja? Sigue en la clase.', ruta: '/api/solicitudes/rechazar-baja' }
      ]);
      
      html += `<tr>
        <td>${window.api.escapeHtml(s.nombre_practicante || s.nombre)}</td>
        <td>${window.api.escapeHtml(s.dia)} ${window.api.escapeHtml(s.hora)}</td>
        <td>${acciones}</td>
      </tr>`;
    }
    tbody.innerHTML = html;
  }
  
  function renderizarClase(solicitudes) {
    const tbody = document.getElementById('lista-clase');
    
    if (solicitudes.length === 0) {
      tbody.innerHTML = '<tr><td colspan="3">No hay practicantes en clase.</td></tr>';
      return;
    }
    
    let html = '';
    for (const s of solicitudes) {
      const acciones = generarAcciones(s, [
        { accion: 'dar_baja', etiqueta: 'Dar de baja', pregunta: '¿Das de baja a este practicante de la clase?', ruta: '/api/solicitudes/dar-baja' }
      ]);
      
      html += `<tr>
        <td>${window.api.escapeHtml(s.nombre_practicante || s.nombre)}</td>
        <td>${window.api.escapeHtml(s.dia)} ${window.api.escapeHtml(s.hora)}</td>
        <td>${acciones}</td>
      </tr>`;
    }
    tbody.innerHTML = html;
  }
  
  function generarAcciones(solicitud, botones) {
    if (confirmarParam === solicitud.id_solicitud && botones.some(b => b.accion === accionParam)) {
      const elegido = botones.find(b => b.accion === accionParam);
      return `<p>${window.api.escapeHtml(elegido.pregunta)}</p>
        <form method="post" data-accion="${window.api.escapeHtml(elegido.ruta)}" data-id="${solicitud.id_solicitud}" class="form-confirmar">
          <button type="submit">Confirmar</button>
        </form>
        <form method="get" action="?"><button type="submit">Volver</button></form>`;
    }
    
    let html = '';
    for (const boton of botones) {
      html += `<form method="get">
        <input type="hidden" name="confirmar" value="${solicitud.id_solicitud}">
        <input type="hidden" name="accion" value="${boton.accion}">
        <button type="submit">${window.api.escapeHtml(boton.etiqueta)}</button>
      </form>`;
    }
    return html;
  }
  
  // Manejar confirmaciones
  document.addEventListener('submit', async function(e) {
    if (e.target.classList.contains('form-confirmar')) {
      e.preventDefault();
      const ruta = e.target.dataset.accion;
      const id = Number(e.target.dataset.id);
      
      try {
        await window.api.post(ruta, { id_solicitud: id });
        const avisoMap = {
          '/api/solicitudes/aceptar': 'aceptada',
          '/api/solicitudes/rechazar': 'rechazada',
          '/api/solicitudes/aceptar-baja': 'baja_ok',
          '/api/solicitudes/rechazar-baja': 'baja_no',
          '/api/solicitudes/dar-baja': 'dada_baja'
        };
        window.location.href = `?aviso=${avisoMap[ruta] || 'aceptada'}`;
      } catch (error) {
        alert('Error: ' + error.message);
      }
    }
  });
})();
