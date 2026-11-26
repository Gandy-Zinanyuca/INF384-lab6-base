const { Router } = require('express');
const repositorio = require('../data/repositorio');

const router = Router();

// GET /cursos?ciclo=N
router.get('/', (req, res) => {
  const { ciclo } = req.query;

  // Sin filtro → devuelve todos los cursos (requisito 1.1)
  if (ciclo === undefined) {
    const cursos = repositorio.listar().map(toDto);
    return res.json(cursos);
  }

  // Con filtro: valida que sea un entero entre 5 y 10 (requisitos 1.2 y 1.3)
  const cicloNum = Number(ciclo);
  if (!Number.isInteger(cicloNum) || cicloNum < 5 || cicloNum > 10) {
    return res.status(400).json({ error: 'ciclo debe ser un entero entre 5 y 10' });
  }

  const cursos = repositorio.listarPorCiclo(cicloNum).map(toDto);
  return res.json(cursos);
});

// GET /cursos/:codigo
router.get('/:codigo', (req, res) => {
  const curso = repositorio.obtener(req.params.codigo);

  if (!curso) {
    return res.status(404).json({ error: 'curso no encontrado' });
  }

  return res.json(toDetalleDto(curso));
});

/**
 * Proyecta un objeto de curso al DTO de lista (sin prerequisites).
 * @param {{ id: string, name: string, credits: number, cycle: number, type: string }} curso
 */
function toDto({ id, name, credits, cycle, type }) {
  return { id, name, credits, cycle, type };
}

/**
 * Proyecta un curso al DTO de detalle, resolviendo los prerequisitos a {id, name}.
 * @param {{ id: string, name: string, credits: number, cycle: number, type: string, prerequisites: string[] }} curso
 */
function toDetalleDto({ id, name, credits, cycle, type, prerequisites }) {
  const prereqResueltos = (prerequisites || []).map((preId) => {
    const pre = repositorio.obtener(preId);
    return pre ? { id: pre.id, name: pre.name } : { id: preId, name: null };
  });
  return { id, name, credits, cycle, type, prerequisites: prereqResueltos };
}

module.exports = router;
