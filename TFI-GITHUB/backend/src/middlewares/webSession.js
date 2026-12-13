const fs = require('fs');
const { texto } = require('../utils/html');
const { noSePudoLeer } = require('../utils/httpErrors');
const { aplicarReglasDelDia } = require('../models/mantenimientoModel');
const { asegurarEsquema } = require('../utils/esquema');

function protegerRol(req, res, next) {
  let pedido = '';
  if (req.path.startsWith('/administrador/')) pedido = 'administrador';
  if (req.path.startsWith('/entrenador/')) pedido = 'entrenador';
  if (req.path.startsWith('/practicante/')) pedido = 'practicante';
  if (pedido === '') {
    next();
    return;
  }
  if (!req.session.rol) {
    res.redirect('/');
    return;
  }
  if (req.session.rol !== pedido) {
    res.redirect('/' + req.session.rol + '/menu.html');
    return;
  }
  next();
}

async function aplicarMantenimiento(req, res, next) {
  if (!req.session || !req.session.rol) {
    next();
    return;
  }
  if (
    !req.path.startsWith('/administrador/') &&
    !req.path.startsWith('/entrenador/') &&
    !req.path.startsWith('/practicante/')
  ) {
    next();
    return;
  }
  try {
    await asegurarEsquema();
    await aplicarReglasDelDia();
    next();
  } catch (error) {
    noSePudoLeer(res, error);
  }
}

function prepararRespuesta(req, res, next) {
  const rol = req.session && req.session.rol;
  const nombre = req.session && req.session.nombre;
  if (!rol || !nombre) {
    next();
    return;
  }
  const etiqueta = rol.charAt(0).toUpperCase() + rol.slice(1);
  const marca = '<p>' + etiqueta + '</p>';
  const puesto = '<p>' + etiqueta + ': ' + texto(nombre) + '</p>';
  const enviar = res.send.bind(res);
  res.send = (cuerpo) => {
    if (typeof cuerpo === 'string') {
      cuerpo = cuerpo.replace(marca, puesto);
      if (cuerpo.includes('</body>') && !cuerpo.includes('/js/compartido/controllers/tablas.controller.js')) {
        const tablas =
          '<script src="/js/compartido/views/tablas.view.js"></script>' +
          '<script src="/js/compartido/services/chat.service.js"></script>' +
          '<script src="/js/compartido/controllers/tablas.controller.js"></script>';
        cuerpo = cuerpo.replace('</body>', tablas + '</body>');
      }
    }
    return enviar(cuerpo);
  };
  const enviarArchivo = res.sendFile.bind(res);
  res.sendFile = (ruta, opciones, callback) => {
    if (!String(ruta).endsWith('.html')) return enviarArchivo(ruta, opciones, callback);
    fs.readFile(ruta, 'utf8', (error, html) => {
      if (error) {
        const aviso = typeof opciones === 'function' ? opciones : callback;
        if (typeof aviso === 'function') aviso(error);
        return;
      }
      res.send(html);
    });
  };
  next();
}

module.exports = { aplicarMantenimiento, prepararRespuesta, protegerRol };