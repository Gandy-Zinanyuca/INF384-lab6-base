/**
 * Tests de integración del servicio de consulta de cursos.
 *
 * Verifica que el servicio consuma correctamente los endpoints
 * GET /cursos y GET /cursos/:codigo de la API existente, y que
 * maneje los errores de comunicación de forma segura (Requisitos
 * 3.1, 3.2 y 3.4).
 *
 * Se usa jest.spyOn sobre el fetch global (disponible en Node >=22)
 * para interceptar las peticiones HTTP sin depender de servidores
 * reales ni de bibliotecas de mocking externas.
 */

const { obtenerCursos, obtenerCurso, ApiCursosError } = require('../src/services/cursos');

// Helpers para crear mocks de Response rápidamente.
function mockResponse(status, body) {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: () => Promise.resolve(body),
  };
}

function networkError(message = 'connection refused') {
  return Promise.reject(new TypeError(message));
}

// ─── obtenerCursos ────────────────────────────────────────────────────────────

describe('obtenerCursos()', () => {
  let fetchSpy;

  beforeEach(() => {
    fetchSpy = jest.spyOn(global, 'fetch');
  });

  afterEach(() => {
    fetchSpy.mockRestore();
  });

  // Requisito 3.1: el servicio consume GET /cursos de la API existente
  test('llama a GET /cursos y devuelve el arreglo de cursos', async () => {
    const cursosFake = [
      { id: '1INF25', name: 'Programación 2', credits: 5, cycle: 5, type: 'obligatorio' },
      { id: '1INF30', name: 'Programación 3', credits: 5, cycle: 6, type: 'obligatorio' },
    ];
    fetchSpy.mockResolvedValueOnce(mockResponse(200, cursosFake));

    const result = await obtenerCursos();

    expect(fetchSpy).toHaveBeenCalledTimes(1);
    const [url] = fetchSpy.mock.calls[0];
    expect(url).toMatch(/\/cursos$/);
    expect(result).toEqual(cursosFake);
  });

  // Requisito 3.4: maneja error de red
  test('lanza ApiCursosError cuando la red falla', async () => {
    fetchSpy.mockReturnValueOnce(networkError('ECONNREFUSED'));

    await expect(obtenerCursos()).rejects.toBeInstanceOf(ApiCursosError);
  });

  // Requisito 3.4: maneja respuestas HTTP con error
  test('lanza ApiCursosError cuando la API responde con status 500', async () => {
    fetchSpy.mockResolvedValueOnce(mockResponse(500, { error: 'internal server error' }));

    await expect(obtenerCursos()).rejects.toBeInstanceOf(ApiCursosError);
  });

  test('el mensaje de ApiCursosError menciona "cursos"', async () => {
    fetchSpy.mockReturnValueOnce(networkError('ECONNREFUSED'));

    await expect(obtenerCursos()).rejects.toThrow(/cursos/i);
  });
});

// ─── obtenerCurso ─────────────────────────────────────────────────────────────

describe('obtenerCurso(codigo)', () => {
  let fetchSpy;

  beforeEach(() => {
    fetchSpy = jest.spyOn(global, 'fetch');
  });

  afterEach(() => {
    fetchSpy.mockRestore();
  });

  // Requisito 3.1: el servicio consume GET /cursos/:codigo
  test('llama a GET /cursos/:codigo y devuelve el detalle del curso', async () => {
    const cursoFake = {
      id: '1INF30',
      name: 'Programación 3',
      credits: 5,
      cycle: 6,
      type: 'obligatorio',
      prerequisites: [{ id: '1INF25', name: 'Programación 2' }],
    };
    fetchSpy.mockResolvedValueOnce(mockResponse(200, cursoFake));

    const result = await obtenerCurso('1INF30');

    expect(fetchSpy).toHaveBeenCalledTimes(1);
    const [url] = fetchSpy.mock.calls[0];
    expect(url).toMatch(/\/cursos\/1INF30$/);
    expect(result).toEqual(cursoFake);
  });

  // El código del curso se codifica correctamente en la URL
  test('codifica el código del curso en la URL', async () => {
    fetchSpy.mockResolvedValueOnce(mockResponse(200, { id: 'ART 101' }));

    await obtenerCurso('ART 101');

    const [url] = fetchSpy.mock.calls[0];
    expect(url).toContain(encodeURIComponent('ART 101'));
  });

  // Requisito 2.5: códigos inexistentes devuelven null, sin error
  test('devuelve null cuando el código no existe (404)', async () => {
    fetchSpy.mockResolvedValueOnce(mockResponse(404, { error: 'curso no encontrado' }));

    const result = await obtenerCurso('NOEXISTE');

    expect(result).toBeNull();
  });

  // Requisito 3.4: maneja error de red
  test('lanza ApiCursosError cuando la red falla', async () => {
    fetchSpy.mockReturnValueOnce(networkError('ETIMEDOUT'));

    await expect(obtenerCurso('1INF30')).rejects.toBeInstanceOf(ApiCursosError);
  });

  // Requisito 3.4: maneja respuestas HTTP con error (distinto de 404)
  test('lanza ApiCursosError cuando la API responde con status 503', async () => {
    fetchSpy.mockResolvedValueOnce(mockResponse(503, { error: 'service unavailable' }));

    await expect(obtenerCurso('1INF30')).rejects.toBeInstanceOf(ApiCursosError);
  });
});
