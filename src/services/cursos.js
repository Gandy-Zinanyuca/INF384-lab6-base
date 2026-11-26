/**
 * Servicio de consulta de cursos.
 *
 * Consume la API de consulta de cursos existente (GET /cursos y
 * GET /cursos/:codigo) como única fuente de información. No duplica
 * la lógica de consulta ni el almacenamiento de cursos del servicio
 * existente (Requisitos 3.1 y 3.2).
 *
 * La URL base de la API se configura mediante la variable de entorno
 * CURSOS_API_URL (ver src/config.js).
 */
const { CURSOS_API_URL } = require('../config');

/**
 * Error que indica un fallo de comunicación con la API de cursos.
 * Las rutas deben capturarlo y responder HTTP 502.
 */
class ApiCursosError extends Error {
  constructor(message) {
    super(message);
    this.name = 'ApiCursosError';
  }
}

/**
 * Realiza una petición GET a la URL indicada y devuelve el cuerpo
 * parseado como JSON.
 *
 * @param {string} url - URL completa del endpoint a consultar.
 * @returns {Promise<any>} Cuerpo de la respuesta parseado como JSON.
 * @throws {ApiCursosError} Si la red falla o el servidor responde con
 *   un código de error.
 */
async function fetchJson(url) {
  let response;
  try {
    response = await fetch(url);
  } catch (err) {
    throw new ApiCursosError(`no se pudo consultar la información de cursos: ${err.message}`);
  }

  if (!response.ok) {
    throw new ApiCursosError(
      `no se pudo consultar la información de cursos: HTTP ${response.status}`,
    );
  }

  return response.json();
}

/**
 * Obtiene la lista completa de cursos disponibles mediante GET /cursos.
 *
 * @returns {Promise<Array>} Arreglo de cursos con id, name, credits,
 *   cycle y type.
 * @throws {ApiCursosError} Si la comunicación con la API falla.
 */
async function obtenerCursos() {
  return fetchJson(`${CURSOS_API_URL}/cursos`);
}

/**
 * Obtiene el detalle de un curso (incluidos sus prerrequisitos)
 * mediante GET /cursos/:codigo.
 *
 * @param {string} codigo - Código del curso a consultar.
 * @returns {Promise<object|null>} Objeto del curso con id, name,
 *   credits, cycle, type y prerequisites; o null si no existe (404).
 * @throws {ApiCursosError} Si la comunicación con la API falla.
 */
async function obtenerCurso(codigo) {
  let response;
  try {
    response = await fetch(`${CURSOS_API_URL}/cursos/${encodeURIComponent(codigo)}`);
  } catch (err) {
    throw new ApiCursosError(`no se pudo consultar la información de cursos: ${err.message}`);
  }

  if (response.status === 404) {
    return null;
  }

  if (!response.ok) {
    throw new ApiCursosError(
      `no se pudo consultar la información de cursos: HTTP ${response.status}`,
    );
  }

  return response.json();
}

module.exports = { CURSOS_API_URL, obtenerCursos, obtenerCurso, ApiCursosError };
