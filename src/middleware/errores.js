// Middleware de manejo de errores (Requisito 3.1 / 3.4).
// Captura errores no controlados y responde con un mensaje genérico,
// sin filtrar detalles internos del servidor.
//
// Casos especiales manejados:
// - SyntaxError de express.json() (body mal formado): responde 400.
// - Body demasiado grande (entity.too.large de body-parser): responde 413.
// - Cualquier otro error: responde 500 con mensaje genérico.
function manejoErrores(err, req, res, next) { // eslint-disable-line no-unused-vars
  console.error(`[error] ${req.method} ${req.originalUrl}:`, err.message || err);

  if (res.headersSent) {
    return next(err);
  }

  // JSON inválido en el cuerpo de la solicitud (express.json lo convierte en SyntaxError)
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return res.status(400).json({ error: 'cuerpo de la solicitud no es JSON válido' });
  }

  // Cuerpo de la solicitud demasiado grande (body-parser lo marca con
  // type 'entity.too.large' y status 413): responder 413 con mensaje
  // genérico, sin exponer detalles internos (Requisitos 4.1 y 4.4).
  if (err.type === 'entity.too.large' || err.status === 413) {
    return res.status(413).json({ error: 'la solicitud excede el tamaño máximo permitido' });
  }

  res.status(500).json({ error: 'error interno del servidor' });
}

module.exports = manejoErrores;
