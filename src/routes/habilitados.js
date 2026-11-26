/**
 * Ruta POST /habilitados.
 *
 * Recibe los cursos aprobados por el alumno y devuelve los cursos
 * que está habilitado para llevar.
 *
 * Manejo de errores (Requisitos 2.2, 2.3, 2.5, 3.4):
 * - 400 si `aprobados` no existe, no es arreglo o tiene elementos no cadena.
 * - 502 si la API de cursos no se puede consultar.
 * - Cualquier otro error se delega al middleware de errores (respuesta
 *   genérica 500) mediante next(err).
 */
const { Router } = require('express');
const { obtenerCursos, obtenerCurso, ApiCursosError } = require('../services/cursos');

const router = Router();

const LIMITE_CODIGOS_APROBADOS = 1000;
const PATRON_CODIGO_CURSO = /^[A-Za-z0-9]{1,20}$/;

/**
 * POST /habilitados
 *
 * Body: { "aprobados": ["1INF25", "1MAT10"] }
 *
 * Responde con el arreglo de cursos habilitados (código, nombre, créditos, ciclo y tipo).
 */
router.post('/', async (req, res, next) => {
  try {
    const { aprobados } = req.body;

    // Requisito 2.2: validar que aprobados exista y sea un arreglo
    if (!Array.isArray(aprobados)) {
      return res.status(400).json({ error: 'aprobados debe ser un arreglo de códigos' });
    }

    // Requisito 2.3: validar que todos los elementos sean cadenas
    if (aprobados.some((item) => typeof item !== 'string')) {
      return res.status(400).json({ error: 'aprobados debe ser un arreglo de códigos' });
    }

    // Requisito 4.1: no aceptar más de 1000 códigos (antes de validar el patrón)
    if (aprobados.length > LIMITE_CODIGOS_APROBADOS) {
      return res.status(413).json({ error: 'la cantidad de códigos aprobados excede el límite permitido' });
    }

    // Requisito 4.2: validar que los códigos tengan un formato aceptable
    if (aprobados.some((codigo) => !PATRON_CODIGO_CURSO.test(codigo))) {
      return res.status(400).json({ error: 'aprobados contiene un código inválido' });
    }

    // Normalizar a mayúsculas y deduplicar (Requisito: Decisiones, mayúsculas/minúsculas)
    const aprobadosSet = new Set(aprobados.map((c) => c.toUpperCase()));

    // Requisito 1.2: obtener todos los cursos disponibles desde la API existente.
    // Los errores de comunicación (ApiCursosError) producen un 502 (Requisito 3.4);
    // cualquier otro error se propaga al middleware de errores.
    let cursos;
    try {
      cursos = await obtenerCursos();
    } catch (err) {
      if (err instanceof ApiCursosError) {
        return res.status(502).json({ error: 'no se pudo consultar la información de cursos' });
      }
      throw err;
    }

    // Obtener los prerrequisitos de cada curso con detalle
    let cursosConPrerrequisitos;
    try {
      cursosConPrerrequisitos = await Promise.all(
        cursos.map(async (curso) => {
          // Requisito 2.5: códigos inexistentes no deben generar errores internos
          const detalle = await obtenerCurso(curso.id);
          // Si el detalle no está disponible, se trata como sin prerrequisitos
          const prerequisites = detalle ? detalle.prerequisites || [] : [];
          return { ...curso, prerequisites };
        }),
      );
    } catch (err) {
      if (err instanceof ApiCursosError) {
        return res.status(502).json({ error: 'no se pudo consultar la información de cursos' });
      }
      throw err;
    }

    // Determinar cursos habilitados
    const habilitados = cursosConPrerrequisitos
      // Requisito 1.4: excluir los cursos ya aprobados
      .filter((curso) => !aprobadosSet.has(curso.id))
      // Requisito 1.3 y 1.5: habilitar si todos sus prerrequisitos están aprobados
      // (los cursos sin prerrequisitos también quedan habilitados por esta lógica)
      .filter((curso) => {
        const prereqs = extraerCodigosPrerequisitos(curso.prerequisites);
        return prereqs.every((preId) => aprobadosSet.has(preId));
      });

    // Requisito 1.6: devolver código, nombre, créditos, ciclo y tipo
    const respuesta = habilitados.map(({ id, name, credits, cycle, type }) => ({
      id,
      name,
      credits,
      cycle,
      type,
    }));

    return res.json(respuesta);
  } catch (err) {
    // Errores no controlados: delegar al middleware de errores para
    // responder 500 con un mensaje genérico y seguro (Requisito 3.4).
    next(err);
  }
});

/**
 * Extrae los códigos de los prerrequisitos independientemente de si
 * vienen como arreglo de strings o como arreglo de objetos {id, name}
 * (la API de detalle devuelve objetos resueltos).
 *
 * @param {Array<string|{id:string}>} prerequisites
 * @returns {string[]}
 */
function extraerCodigosPrerequisitos(prerequisites) {
  if (!Array.isArray(prerequisites)) return [];
  return prerequisites.map((p) => (typeof p === 'string' ? p : p.id));
}

module.exports = router;
