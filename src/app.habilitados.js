/**
 * Aplicación Express del servicio de cursos habilitados.
 *
 * - Configura express.json() para recibir solicitudes JSON (Requisito 3.3).
 * - Monta el router de habilitados en /habilitados (Requisito 1.1).
 * - Incluye middleware de manejo de errores para respuestas seguras (Requisito 3.4).
 *
 * La URL base de la API de consulta de cursos se configura mediante la
 * variable de entorno CURSOS_API_URL (ver src/config.js).
 */
const express = require('express');

const app = express();

// Middleware: parseo de JSON (Requisito 3.3).
// Límite de tamaño del body (Requisito 4.1 / 4.4): las solicitudes que
// excedan 100kb son rechazadas con 413 por el propio middleware, con un
// mensaje genérico gestionado por el middleware de errores.
app.use(express.json({ limit: '100kb' }));

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', servicio: 'habilitados' });
});

// Rutas del servicio
app.use('/habilitados', require('./routes/habilitados'));

// Middleware de manejo de errores (Requisito 3.4): debe ir al final
app.use(require('./middleware/errores'));

module.exports = app;
