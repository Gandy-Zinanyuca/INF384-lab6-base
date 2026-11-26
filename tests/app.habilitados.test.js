/**
 * Tests de configuración de la aplicación (Tarea 5).
 *
 * Verifica que:
 * - express.json() esté configurado (el body se parsea como JSON).
 * - El router esté montado en /habilitados.
 * - Todas las respuestas sean JSON (Content-Type: application/json).
 * - El servicio utilice la configuración de conexión de la API existente
 *   (CURSOS_API_URL) al consultar los endpoints.
 *
 * Requisitos: 1.1, 3.1, 3.3
 */

// Definir la URL de la API antes de requerir cualquier módulo del
// servicio, ya que src/config.js la lee al momento del require.
process.env.CURSOS_API_URL = 'http://cursos-api-prueba:4321';

const request = require('supertest');
const app = require('../src/app.habilitados');
const { CURSOS_API_URL } = require('../src/config');

// ─── Middleware express.json() y montaje del router ──────────────────────────

describe('Configuración de la aplicación (Tarea 5)', () => {
  test('express.json() está configurado como middleware', () => {
    const capas = app._router.stack.map((l) => l.name);
    expect(capas).toContain('jsonParser');
  });

  test('el router de /habilitados está montado', async () => {
    const res = await request(app)
      .post('/habilitados')
      .send({ aprobados: [] });

    // La ruta existe y responde (200 con la API simulada o 502 sin API),
    // lo que demuestra que el router está montado en /habilitados.
    expect([200, 502]).toContain(res.status);
  });

  test('GET /health responde 200 con JSON', async () => {
    const res = await request(app).get('/health');

    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toMatch(/application\/json/);
    expect(res.body).toEqual({ status: 'ok', servicio: 'habilitados' });
  });
});

// ─── Respuestas en formato JSON (Requisito 3.3) ──────────────────────────────

describe('Respuestas en formato JSON (Requisito 3.3)', () => {
  test('la respuesta exitosa tiene Content-Type application/json', async () => {
    const fetchSpy = jest.spyOn(global, 'fetch');
    fetchSpy.mockImplementation(() =>
      Promise.resolve({
        ok: true,
        status: 200,
        json: () => Promise.resolve([]),
      }),
    );

    try {
      const res = await request(app)
        .post('/habilitados')
        .send({ aprobados: [] });

      expect(res.status).toBe(200);
      expect(res.headers['content-type']).toMatch(/application\/json/);
    } finally {
      fetchSpy.mockRestore();
    }
  });

  test('las respuestas de error tienen Content-Type application/json', async () => {
    const res = await request(app)
      .post('/habilitados')
      .send({ aprobados: '1INF25' });

    expect(res.status).toBe(400);
    expect(res.headers['content-type']).toMatch(/application\/json/);
  });

  test('el JSON mal formado responde 400 con Content-Type application/json', async () => {
    const res = await request(app)
      .post('/habilitados')
      .set('Content-Type', 'application/json')
      .send('{aprobados: }');

    expect(res.status).toBe(400);
    expect(res.headers['content-type']).toMatch(/application\/json/);
    expect(res.body).toEqual({ error: 'cuerpo de la solicitud no es JSON válido' });
  });
});

// ─── Uso de la configuración de conexión de la API existente (Requisito 3.1) ─

describe('Uso de la configuración de la API existente (Requisito 3.1)', () => {
  let fetchSpy;

  beforeEach(() => {
    fetchSpy = jest.spyOn(global, 'fetch');
  });

  afterEach(() => {
    fetchSpy.mockRestore();
  });

  test('CURSOS_API_URL refleja la variable de entorno configurada', () => {
    expect(CURSOS_API_URL).toBe('http://cursos-api-prueba:4321');
  });

  test('GET /cursos se consulta contra la URL base configurada', async () => {
    fetchSpy.mockImplementation(() =>
      Promise.resolve({
        ok: true,
        status: 200,
        json: () => Promise.resolve([]),
      }),
    );

    const res = await request(app)
      .post('/habilitados')
      .send({ aprobados: [] });

    expect(res.status).toBe(200);
    expect(fetchSpy).toHaveBeenCalled();
    const url = fetchSpy.mock.calls[0][0];
    expect(url).toContain('http://cursos-api-prueba:4321/cursos');
  });

  test('GET /cursos/:codigo se consulta contra la URL base configurada', async () => {
    const LISTA = [
      { id: '1INF25', name: 'Programación 2', credits: 5.0, cycle: 5, type: 'obligatorio' },
    ];
    const DETALLE = { ...LISTA[0], prerequisites: [] };

    fetchSpy.mockImplementation((url) => {
      if (/\/cursos$/.test(url)) {
        return Promise.resolve({
          ok: true,
          status: 200,
          json: () => Promise.resolve(LISTA),
        });
      }
      return Promise.resolve({
        ok: true,
        status: 200,
        json: () => Promise.resolve(DETALLE),
      });
    });

    const res = await request(app)
      .post('/habilitados')
      .send({ aprobados: [] });

    expect(res.status).toBe(200);
    const urls = fetchSpy.mock.calls.map((c) => c[0]);
    expect(urls.some((u) => /http:\/\/cursos-api-prueba:4321\/cursos\/1INF25$/.test(u))).toBe(true);
  });
});
