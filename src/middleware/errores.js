// Middleware de manejo de errores (Requisito 3.1).
// Captura errores no controlados y responde con un mensaje genérico,
// sin filtrar detalles internos del servidor.
function manejoErrores(err, req, res, next) { // eslint-disable-line no-unused-vars
  console.error(`[error] ${req.method} ${req.originalUrl}:`, err.message || err);

  if (res.headersSent) {
    return next(err);
  }

  res.status(500).json({ error: 'error interno del servidor' });
}

module.exports = manejoErrores;
