(async function() {
  await window.app.init('administrador');
  
  const params = new URLSearchParams(window.location.search);
  const ver = params.get('ver') || 'practicantes';
  const id = params.get('id');
  
  if (ver === 'practicantes' && id) {
    await cargarDetallePracticante(id);
  } else if (ver === 'practicantes') {
    await cargarPracticantes();
  } else if (ver === 'entrenadores') {
    await cargarEntrenadores();
  }
  
  async function cargarDetallePracticante(idPracticante) {
    try {
      const data = await window.api.get(`/api/practicantes/${idPracticante}`);
      const container = document.getElementById('fichas-vista') || document.querySelector('main');
      
      let html = `
        <h2>Ficha de ${window.api.escapeHtml(data.nombre)}</h2>
        <p><a href="fichas.html">← Volver a la lista</a></p>
        <dl>
          <dt>Nombre:</dt><dd>${window.api.escapeHtml(data.nombre)}</dd>
          <dt>Correo:</dt><dd>${window.api.escapeHtml(data.correo)}</dd>
          <dt>Estado:</dt><dd>${data.estado}</dd>
          <dt>Cuota al día:</dt><dd>${data.cuota_al_dia ? 'Sí' : 'No'}</dd>
          <dt>Entrenador:</dt><dd>${window.api.escapeHtml(data.nombre_entrenador || 'Sin asignar')}</dd>
        </dl>
      `;
      
      container.innerHTML = html;
    } catch (error) {
      console.error('Error cargando detalle:', error);
      document.querySelector('main').innerHTML = `<p>Error: ${error.message}</p>`;
    }
  }
  
  async function cargarPracticantes() {
    try {
      const params = new URLSearchParams(window.location.search);
      const avisos = { baja: 'Quedó inactivo.', alta: 'Quedó activo.', sacado: 'Quedó sacado.' };
      const avisoEl = document.getElementById('aviso');
      if (avisoEl && avisos[params.get('aviso')]) avisoEl.textContent = avisos[params.get('aviso')];

      const data = await window.api.get('/api/practicantes');
      const container = document.getElementById('fichas-vista') || document.querySelector('main');
      const esc = window.api.escapeHtml;
      const lista = data.practicantes || [];
      let html =
        '<nav class="dias" aria-label="Fichas">' +
        '<a href="/administrador/fichas.html?ver=practicantes" class="dia-elegido">Practicantes</a>' +
        '<a href="/administrador/fichas.html?ver=entrenadores">Entrenadores</a></nav>' +
        '<p class="ficha-buscar"><label for="buscar-ficha">Buscar por nombre</label>' +
        '<input id="buscar-ficha" type="search" maxlength="80" autocomplete="off"></p>' +
        '<div class="ficha-lista" id="lista-fichas">';
      if (lista.length === 0) html += '<p>No hay practicantes.</p>';
      for (const fila of lista) {
        const cuota = fila.cuota_al_dia ? 'sí' : 'no';
        const siguiente = fila.estado === 'activo' ? 'inactivo' : 'activo';
        html +=
          '<article class="ficha-item" data-nombre="' + esc(String(fila.nombre).toLowerCase()) + '">' +
          '<p class="ficha-nombre">' + esc(fila.nombre) + '</p>' +
          '<p class="ficha-dato">' + esc(fila.estado) + ' · Cuota ' + cuota + '</p>' +
          '<p class="ficha-dato">' + esc(fila.turnos || 'Sin turno aceptado') + '</p>' +
          '<form class="form-estado" data-id="' + fila.id_practicante + '" data-estado="' + siguiente + '">' +
          '<button type="submit">' + (fila.estado === 'activo' ? 'Dar de baja' : 'Activar') + '</button></form></article>';
      }
      html += '</div>';
      container.innerHTML = html;
      container.querySelectorAll('.form-estado').forEach((form) => {
        form.addEventListener('submit', async (e) => {
          e.preventDefault();
          const id = form.dataset.id;
          const estado = form.dataset.estado;
          await window.api.put('/api/practicantes/' + id + '/estado', { estado });
          window.location.href = 'fichas.html?aviso=' + (estado === 'inactivo' ? 'baja' : 'alta');
        });
      });
      window.app.activarAtlasTablas();
    } catch (error) {
      console.error('Error cargando practicantes:', error);
    }
  }
  
  function diaDeHoy() {
    return ['domingo', 'lunes', 'martes', 'miercoles', 'jueves', 'viernes', 'sabado'][new Date().getDay()];
  }

  function calendarioFichas(turnos, diaElegido, idEntrenador) {
    const dias = [
      ['lunes', 'Lunes'], ['martes', 'Martes'], ['miercoles', 'Miércoles'],
      ['jueves', 'Jueves'], ['viernes', 'Viernes'], ['sabado', 'Sábado'], ['domingo', 'Domingo']
    ];
    let diasHtml = '<nav class="dias" aria-label="Días de la semana">';
    for (const dia of dias) {
      const clase = dia[0] === diaElegido ? ' class="dia-elegido"' : '';
      diasHtml +=
        '<a href="/administrador/fichas.html?ver=entrenadores&id_entrenador=' + idEntrenador +
        '&dia=' + dia[0] + '"' + clase + '>' + dia[1] + '</a>';
    }
    diasHtml += '</nav>';
    const porHora = new Map();
    for (const fila of turnos) {
      if (fila.dia !== diaElegido) continue;
      porHora.set(String(fila.hora).slice(0, 5), fila);
    }
    let hayTurno = false;
    let horas = '<div class="dia-horas">';
    for (let hora = 0; hora < 24; hora += 1) {
      const marca = String(hora).padStart(2, '0') + ':00';
      const fila = porHora.get(marca);
      horas += '<div class="hora-fila"><div class="hora-marca">' + marca + '</div><div class="hora-opciones">';
      if (!fila) {
        horas += '<p class="hora-vacia">Sin turno</p>';
      } else {
        hayTurno = true;
        const lugares = Number(fila.cupo) - Number(fila.aceptadas);
        horas +=
          '<label class="hora-en-agenda">' +
          '<input type="checkbox" name="sacar_hora" value="' + marca + '">' +
          '<span>' + window.app.tipoDeTurno(fila.tipo) + '</span>' +
          '<span>Cupo ' + fila.cupo + ' · ' + fila.aceptadas + ' · ' + (lugares < 0 ? 0 : lugares) + '</span></label>';
      }
      horas += '</div></div>';
    }
    horas += '</div>';
    if (!hayTurno) return diasHtml + horas;
    return diasHtml +
      '<form method="get" action="/administrador/fichas.html#confirmar-sacar">' +
      '<input type="hidden" name="ver" value="entrenadores">' +
      '<input type="hidden" name="id_entrenador" value="' + idEntrenador + '">' +
      '<input type="hidden" name="dia" value="' + diaElegido + '">' +
      '<input type="hidden" name="sacar" value="1">' +
      horas +
      '<div class="agenda-acciones"><button type="submit">Quitar</button></div></form>';
  }

  async function cargarEntrenadores() {
    try {
      const paramsVista = new URLSearchParams(window.location.search);
      const data = await window.api.get('/api/usuarios/entrenadores');
      const container = document.getElementById('fichas-vista') || document.querySelector('main');
      const esc = window.api.escapeHtml;
      const entrenadores = data.entrenadores || [];
      const pedido = Number(paramsVista.get('id_entrenador'));
      const idEntrenador = entrenadores.some((fila) => Number(fila.id_entrenador) === pedido) ? pedido : 0;
      const diasValidos = ['lunes', 'martes', 'miercoles', 'jueves', 'viernes', 'sabado', 'domingo'];
      const diaPedido = String(paramsVista.get('dia') || '').toLowerCase();
      const diaElegido = diasValidos.includes(diaPedido) ? diaPedido : diaDeHoy();
      let tabs =
        '<nav class="dias" aria-label="Fichas">' +
        '<a href="/administrador/fichas.html?ver=practicantes">Practicantes</a>' +
        '<a href="/administrador/fichas.html?ver=entrenadores" class="dia-elegido">Entrenadores</a></nav>';
      let lista = '<nav class="dias" aria-label="Entrenadores">';
      for (const fila of entrenadores) {
        const clase = Number(fila.id_entrenador) === idEntrenador ? ' class="dia-elegido"' : '';
        lista +=
          '<a href="/administrador/fichas.html?ver=entrenadores&id_entrenador=' + fila.id_entrenador + '"' + clase + '>' +
          esc(fila.nombre) + '</a>';
      }
      lista += '</nav>';
      if (entrenadores.length === 0) {
        container.innerHTML = tabs + lista + '<p>No hay entrenadores.</p>';
        return;
      }
      if (idEntrenador === 0) {
        let html = tabs + lista + '<div class="ficha-lista" id="lista-entrenadores-fichas">';
        for (const fila of entrenadores) {
          html +=
            '<article class="ficha-item">' +
            '<p class="ficha-nombre">' + esc(fila.nombre) + '</p>' +
            '<p class="ficha-dato">' + fila.horarios + ' horarios · ' + fila.a_cargo + ' a cargo</p>' +
            '<form method="get" action="/administrador/fichas.html">' +
            '<input type="hidden" name="ver" value="entrenadores">' +
            '<input type="hidden" name="id_entrenador" value="' + fila.id_entrenador + '">' +
            '<button type="submit">Ver agenda</button></form></article>';
        }
        html += '</div>';
        container.innerHTML = html;
        window.app.activarAtlasTablas();
        return;
      }
      const elegido = entrenadores.find((fila) => Number(fila.id_entrenador) === idEntrenador);
      const turnosData = await window.api.get('/api/usuarios/entrenadores/' + idEntrenador + '/turnos');
      container.innerHTML =
        tabs + lista +
        '<p class="ficha-dato">' + esc(elegido.nombre) + ' · ' + elegido.a_cargo + ' a cargo</p>' +
        calendarioFichas(turnosData.turnos || [], diaElegido, idEntrenador);
    } catch (error) {
      console.error('Error cargando entrenadores:', error);
    }
  }
  
  window.cambiarEstado = async function(idPracticante, nuevoEstado) {
    try {
      await window.api.put(`/api/practicantes/${idPracticante}/estado`, { estado: nuevoEstado });
      alert('Estado actualizado');
      cargarPracticantes();
    } catch (error) {
      alert('Error: ' + error.message);
    }
  };
})();
