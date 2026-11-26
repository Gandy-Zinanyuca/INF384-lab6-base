const request = require('supertest');
const app = require('../src/app');
const repositorio = require('../src/data/repositorio');

describe('GET /cursos', () => {
  // Requisito 1.1
  test('devuelve 200 con todos los cursos y sus campos id, name, credits, cycle, type', async () => {
    const res = await request(app).get('/cursos');

    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
    expect(res.body).toHaveLength(repositorio.listar().length);
    expect(res.body).toHaveLength(87);

    for (const curso of res.body) {
      expect(curso).toHaveProperty('id');
      expect(curso).toHaveProperty('name');
      expect(curso).toHaveProperty('credits');
      expect(curso).toHaveProperty('cycle');
      expect(curso).toHaveProperty('type');
      expect(typeof curso.id).toBe('string');
      expect(typeof curso.name).toBe('string');
      expect(typeof curso.credits).toBe('number');
      // cycle puede ser un entero o null para cursos electivos sin ciclo fijo
      expect(curso.cycle === null || typeof curso.cycle === 'number').toBe(true);
      expect(curso.type).toMatch(/^(obligatorio|electivo)$/);
      expect(curso).not.toHaveProperty('prerequisites');
    }
  });

  // Requisito 1.2
  test('con ?ciclo=N devuelve solo los cursos de ese ciclo', async () => {
    const res = await request(app).get('/cursos?ciclo=6');

    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
    expect(res.body.length).toBeGreaterThan(0);
    expect(res.body.every((curso) => curso.cycle === 6)).toBe(true);

    const esperados = repositorio.listarPorCiclo(6);
    expect(res.body).toHaveLength(esperados.length);
  });

  // Requisito 1.2 (límite superior)
  test('con ?ciclo=10 devuelve solo los cursos del ciclo 10', async () => {
    const res = await request(app).get('/cursos?ciclo=10');

    expect(res.status).toBe(200);
    expect(res.body.every((curso) => curso.cycle === 10)).toBe(true);
    expect(res.body).toHaveLength(3);
  });

  // Requisito 1.3
  test.each([
    ['abc', 'no numérico'],
    ['5.5', 'decimal'],
    ['', 'vacío'],
    ['4', 'menor al rango'],
    ['11', 'mayor al rango'],
    ['0', 'cero'],
    ['-6', 'negativo'],
  ])('con ?ciclo=%s (%s) responde 400 con mensaje de error', async (valor) => {
    const res = await request(app).get(`/cursos?ciclo=${valor}`);

    expect(res.status).toBe(400);
    expect(res.body).toEqual({ error: 'ciclo debe ser un entero entre 5 y 10' });
  });
});

describe('GET /cursos/:codigo', () => {
  // Requisito 2.1
  test('con un código existente devuelve 200 con el curso y sus requisitos resueltos', async () => {
    const res = await request(app).get('/cursos/1INF30');

    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      id: '1INF30',
      name: 'Programación 3',
      credits: 5.0,
      cycle: 6,
      type: 'obligatorio',
      prerequisites: [{ id: '1INF25', name: 'Programación 2' }],
    });
  });

  // Requisito 2.1: cada prerequisito incluye id y name, y los id existen en la malla
  test('los prerequisitos de cualquier curso incluyen id y name resueltos', async () => {
    const cursos = repositorio.listar().filter((c) => c.prerequisites.length > 0);

    for (const curso of cursos) {
      const res = await request(app).get(`/cursos/${encodeURIComponent(curso.id)}`);

      expect(res.status).toBe(200);
      expect(res.body.prerequisites).toHaveLength(curso.prerequisites.length);
      for (const pre of res.body.prerequisites) {
        expect(typeof pre.id).toBe('string');
        expect(typeof pre.name).toBe('string');
        const esperado = repositorio.obtener(pre.id);
        expect(esperado).toBeDefined();
        expect(pre.name).toBe(esperado.name);
      }
    }
  });

  // Requisito 2.1: curso sin prerequisitos
  test('un curso sin prerequisitos devuelve prerequisites: []', async () => {
    const res = await request(app).get('/cursos/1GES92');

    expect(res.status).toBe(200);
    expect(res.body.prerequisites).toEqual([]);
  });

  // Requisito 2.2
  test('con un código inexistente responde 404 con mensaje de error', async () => {
    const res = await request(app).get('/cursos/NOEXISTE9');

    expect(res.status).toBe(404);
    expect(res.body).toEqual({ error: 'curso no encontrado' });
  });
});
