/**
 * Configuración centralizada del servicio de habilitados.
 * Lee las variables de entorno necesarias para su funcionamiento.
 *
 * CURSOS_API_URL: URL base de la API de consulta de cursos existente.
 *   Ejemplo: http://localhost:3000
 */

// Carga .env si existe (entornos locales). En producción las vars ya están en el entorno.
try {
  require('dotenv').config();
} catch (_) {
  // dotenv es opcional; si no está instalado se ignora.
}

const CURSOS_API_URL = process.env.CURSOS_API_URL || 'http://localhost:3000';

module.exports = { CURSOS_API_URL };
