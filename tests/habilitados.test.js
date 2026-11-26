/**
 * Tests de integración para POST /habilitados.
 *
 * Verifica los criterios de aceptación de los Requisitos 1.x y 2.x.
 *
 * Se usa jest.spyOn sobre fetch global para simular las respuestas
 * de la API de cursos sin depender de un servidor real.
 */

const request = require('supertest');
const app = require('../src/app.habilitados');

// ─── Helpers ──────────────────────────────────────────────────────────────────

/**
 * Genera una respuesta HTTP simulada para jest.spyOn(global, 'fetch').
 */
function mockResponse(status, body) {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: () => Promise.resolve(body),
  };
}

/**
 * Cursos de prueba simplificados:
 *   1INF25 — Programación 2 (ciclo 5, sin prerrequisitos)
 *   1INF30 — Programación 3 (ciclo 6, prerrequisito: 1INF25)
 *   1INF32 — Algoritmos Avanzados (ciclo 6, prerrequisitos: 1INF27, 1INF25)
 *   1INF27 — Algoritmia y ED (ciclo 5, sin prerrequisitos)
 */
const LISTA_CURSOS = [
  { id: '1INF25', name: 'Programación 2', credits: 5.0, cycle: 5, type: 'obligatorio' },
  { id: '1INF27', name: 'Algoritmia y Estructura de Datos', credits: 3.5, cycle: 5, type: 'obligatorio' },
  { id: '1INF30', name: 'Programación 3', credits: 5.0, cycle: 6, type: 'obligatorio' },
  { id: '1INF32', name: 'Algoritmos Avanzados', credits: 2.5, cycle: 6, type: 'obligatorio' },
];

const DETALLE_1INF25 = { ...LISTA_CURSOS[0], prerequisites: [] };
const DETALLE_1INF27 = { ...LISTA_CURSOS[1], prerequisites: [] };
const DETALLE_1INF30 = { ...LISTA_CURSOS[2], prerequisites: [{ id: '1INF25', name: 'Programación 2' }] };
const DETALLE_1INF32 = {
  ...LISTA_CURSOS[3],
  prerequisites: [
    { id: '1INF27', name: 'Algoritmia y Estructura de Datos' },
    { id: '1INF25', name: 'Programación 2' },
  ],
};

const DETALLES = {
  '1INF25': DETALLE_1INF25,
  '1INF27': DETALLE_1INF27,
  '1INF30': DETALLE_1INF30,
  '1INF32': DETALLE_1INF32,
};

/**
 * Configura fetchSpy para responder a GET /cursos con LISTA_CURSOS y a
 * GET /cursos/:codigo con el detalle correspondiente.
 */
function mockCursosApi(fetchSpy, detalles = DETALLES, listaCursos = LISTA_CURSOS) {
  fetchSpy.mockImplementation((url) => {
    // GET /cursos (sin más segmentos)
    if (/\/cursos$/.test(url)) {
      return Promise.resolve(mockResponse(200, listaCursos));
    }
    // GET /cursos/:codigo
    const match = url.match(/\/cursos\/(.+)$/);
    if (match) {
      const codigo = decodeURIComponent(match[1]);
      const detalle = detalles[codigo];
      if (detalle) return Promise.resolve(mockResponse(200, detalle));
      return Promise.resolve(mockResponse(404, { error: 'curso no encontrado' }));
    }
    return Promise.resolve(mockResponse(404, {}));
  });
}

// ─── Validaciones de entrada (Requisito 2) ────────────────────────────────────

describe('POST /habilitados — validación de entrada', () => {
  // Requisito 2.2: aprobados ausente
  test('responde 400 si no se envía el campo aprobados', async () => {
    const res = await request(app).post('/habilitados').send({});

    expect(res.status).toBe(400);
    expect(res.body).toEqual({ error: 'aprobados debe ser un arreglo de códigos' });
  });

  // Requisito 2.2: aprobados no es un arreglo (string)
  test('responde 400 si aprobados es una cadena', async () => {
    const res = await request(app)
      .post('/habilitados')
      .send({ aprobados: '1INF25' });

    expect(res.status).toBe(400);
    expect(res.body).toEqual({ error: 'aprobados debe ser un arreglo de códigos' });
  });

  // Requisito 2.2: aprobados es null
  test('responde 400 si aprobados es null', async () => {
    const res = await request(app)
      .post('/habilitados')
      .send({ aprobados: null });

    expect(res.status).toBe(400);
    expect(res.body).toEqual({ error: 'aprobados debe ser un arreglo de códigos' });
  });

  // Requisito 2.3: algún elemento no es una cadena
  test('responde 400 si algún elemento de aprobados no es una cadena', async () => {
    const res = await request(app)
      .post('/habilitados')
      .send({ aprobados: ['1INF25', 42, '1INF27'] });

    expect(res.status).toBe(400);
    expect(res.body).toEqual({ error: 'aprobados debe ser un arreglo de códigos' });
  });
});

// ─── Lógica de habilitados (Requisito 1) ─────────────────────────────────────

describe('POST /habilitados — lógica de habilitados', () => {
  let fetchSpy;

  beforeEach(() => {
    fetchSpy = jest.spyOn(global, 'fetch');
  });

  afterEach(() => {
    fetchSpy.mockRestore();
  });

  // Requisito 1.1 y 1.6: responde 200 con los campos correctos
  test('responde 200 con cursos que tienen id, name, credits, cycle y type', async () => {
    mockCursosApi(fetchSpy);

    const res = await request(app)
      .post('/habilitados')
      .send({ aprobados: ['1INF25'] });

    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);

    for (const curso of res.body) {
      expect(curso).toHaveProperty('id');
      expect(curso).toHaveProperty('name');
      expect(curso).toHaveProperty('credits');
      expect(curso).toHaveProperty('cycle');
      expect(curso).toHaveProperty('type');
      // No debe incluir prerequisites en la respuesta
      expect(curso).not.toHaveProperty('prerequisites');
    }
  });

  // Requisito 1.3: habilitado cuando todos sus prerrequisitos están aprobados
  test('incluye cursos cuyo único prerrequisito está aprobado', async () => {
    mockCursosApi(fetchSpy);

    // 1INF30 requiere 1INF25; aprobamos 1INF25 → 1INF30 debe quedar habilitado
    const res = await request(app)
      .post('/habilitados')
      .send({ aprobados: ['1INF25'] });

    expect(res.status).toBe(200);
    const ids = res.body.map((c) => c.id);
    expect(ids).toContain('1INF30');
  });

  // Requisito 1.3: NO habilitado si falta algún prerrequisito
  test('no incluye cursos cuyo prerrequisito no está aprobado', async () => {
    mockCursosApi(fetchSpy);

    // 1INF30 requiere 1INF25; aprobamos solo 1INF27 → 1INF30 NO debe aparecer
    const res = await request(app)
      .post('/habilitados')
      .send({ aprobados: ['1INF27'] });

    expect(res.status).toBe(200);
    const ids = res.body.map((c) => c.id);
    expect(ids).not.toContain('1INF30');
  });

  // Requisito 1.3: múltiples prerrequisitos — todos deben estar aprobados
  test('incluye cursos con múltiples prerrequisitos solo si todos están aprobados', async () => {
    mockCursosApi(fetchSpy);

    // 1INF32 requiere 1INF27 y 1INF25; aprobamos ambos → debe quedar habilitado
    const res = await request(app)
      .post('/habilitados')
      .send({ aprobados: ['1INF25', '1INF27'] });

    expect(res.status).toBe(200);
    const ids = res.body.map((c) => c.id);
    expect(ids).toContain('1INF32');
  });

  // Requisito 1.3: NO habilitado si solo tiene parte de los prerrequisitos
  test('no incluye cursos con múltiples prerrequisitos si solo se cumple uno', async () => {
    mockCursosApi(fetchSpy);

    // 1INF32 requiere 1INF27 y 1INF25; solo aprobamos uno → NO debe aparecer
    const res = await request(app)
      .post('/habilitados')
      .send({ aprobados: ['1INF25'] });

    expect(res.status).toBe(200);
    const ids = res.body.map((c) => c.id);
    expect(ids).not.toContain('1INF32');
  });

  // Requisito 1.4: no incluye cursos ya aprobados
  test('excluye los cursos que el alumno ya aprobó', async () => {
    mockCursosApi(fetchSpy);

    // 1INF25 está aprobado → no debe aparecer en habilitados
    const res = await request(app)
      .post('/habilitados')
      .send({ aprobados: ['1INF25'] });

    expect(res.status).toBe(200);
    const ids = res.body.map((c) => c.id);
    expect(ids).not.toContain('1INF25');
  });

  // Requisito 1.5: cursos sin prerrequisitos quedan habilitados (si no fueron aprobados)
  test('incluye cursos sin prerrequisitos que el alumno no ha aprobado', async () => {
    mockCursosApi(fetchSpy);

    // 1INF25 e 1INF27 no tienen prerrequisitos; enviamos arreglo vacío → ambos habilitados
    const res = await request(app)
      .post('/habilitados')
      .send({ aprobados: [] });

    expect(res.status).toBe(200);
    const ids = res.body.map((c) => c.id);
    expect(ids).toContain('1INF25');
    expect(ids).toContain('1INF27');
  });

  // Requisito 2.4: arreglo vacío → solo cursos sin prerrequisitos
  test('con aprobados vacío devuelve solo los cursos sin prerrequisitos', async () => {
    mockCursosApi(fetchSpy);

    const res = await request(app)
      .post('/habilitados')
      .send({ aprobados: [] });

    expect(res.status).toBe(200);
    const ids = res.body.map((c) => c.id);
    // 1INF30 y 1INF32 tienen prerrequisitos → no deben aparecer
    expect(ids).not.toContain('1INF30');
    expect(ids).not.toContain('1INF32');
    // Sin prerrequisitos → sí deben aparecer
    expect(ids).toContain('1INF25');
    expect(ids).toContain('1INF27');
  });

  // Requisito 2.5: códigos inexistentes en aprobados no deben generar errores
  test('no falla si aprobados contiene códigos inexistentes', async () => {
    mockCursosApi(fetchSpy);

    const res = await request(app)
      .post('/habilitados')
      .send({ aprobados: ['NOEXISTE999'] });

    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
  });
});

// ─── Errores de comunicación con la API ───────────────────────────────────────

describe('POST /habilitados — error de API de cursos', () => {
  let fetchSpy;

  beforeEach(() => {
    fetchSpy = jest.spyOn(global, 'fetch');
  });

  afterEach(() => {
    fetchSpy.mockRestore();
  });

  test('responde 502 cuando la API de cursos falla al listar', async () => {
    fetchSpy.mockRejectedValueOnce(new TypeError('connection refused'));

    const res = await request(app)
      .post('/habilitados')
      .send({ aprobados: [] });

    expect(res.status).toBe(502);
    expect(res.body).toEqual({ error: 'no se pudo consultar la información de cursos' });
  });

  test('responde 502 cuando la API de cursos responde con status 500', async () => {
    fetchSpy.mockResolvedValueOnce(mockResponse(500, { error: 'internal error' }));

    const res = await request(app)
      .post('/habilitados')
      .send({ aprobados: [] });

    expect(res.status).toBe(502);
    expect(res.body).toEqual({ error: 'no se pudo consultar la información de cursos' });
  });
});

// ─── Error 502 al consultar detalles de un curso ─────────────────────────────

describe('POST /habilitados — 502 al consultar detalle de un curso', () => {
  let fetchSpy;

  beforeEach(() => {
    fetchSpy = jest.spyOn(global, 'fetch');
  });

  afterEach(() => {
    fetchSpy.mockRestore();
  });

  // Requisito 3.4: si la API falla al pedir el detalle, también debe responder 502
  test('responde 502 cuando la API de cursos falla al obtener el detalle', async () => {
    fetchSpy.mockImplementation((url) => {
      if (/\/cursos$/.test(url)) {
        return Promise.resolve(mockResponse(200, LISTA_CURSOS));
      }
      // El detalle de cualquier curso falla
      return Promise.reject(new TypeError('connection refused'));
    });

    const res = await request(app)
      .post('/habilitados')
      .send({ aprobados: [] });

    expect(res.status).toBe(502);
    expect(res.body).toEqual({ error: 'no se pudo consultar la información de cursos' });
  });
});

// ─── Cuerpo JSON mal formado ──────────────────────────────────────────────────

describe('POST /habilitados — cuerpo no JSON', () => {
  // Requisito 3.4: el middleware de errores debe manejar JSON inválido
  test('responde 400 cuando el cuerpo no es JSON válido', async () => {
    const res = await request(app)
      .post('/habilitados')
      .set('Content-Type', 'application/json')
      .send('{aprobados: []}'); // JSON inválido (clave sin comillas)

    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty('error');
  });
});

// ─── Middleware genérico de errores en la app habilitados ─────────────────────

describe('Middleware de errores en app habilitados (Requisito 3.4)', () => {
  const express = require('express');
  const manejoErrores = require('../src/middleware/errores');

  function crearAppConError(mensaje) {
    const appPrueba = express();
    appPrueba.get('/explota', () => {
      throw new Error(mensaje);
    });
    appPrueba.use(manejoErrores);
    return appPrueba;
  }

  test('un error no controlado responde 500 con mensaje genérico', async () => {
    const res = await request(crearAppConError('fallo secreto')).get('/explota');

    expect(res.status).toBe(500);
    expect(res.body).toEqual({ error: 'error interno del servidor' });
    expect(JSON.stringify(res.body)).not.toContain('fallo secreto');
  });

  test('el middleware de errores está montado en app.habilitados', () => {
    const appHabilitados = require('../src/app.habilitados');
    const capas = appHabilitados._router.stack.filter(
      (l) => l.name !== 'query' && l.name !== 'expressInit',
    );
    const ultima = capas[capas.length - 1];
    expect(ultima.name).toBe('manejoErrores');
  });
});

// ─── Requisito 4: seguridad de las entradas ───────────────────────────────────

describe('POST /habilitados — Requisito 4: seguridad y límites', () => {
  let fetchSpy;

  beforeEach(() => {
    fetchSpy = jest.spyOn(global, 'fetch');
  });

  afterEach(() => {
    fetchSpy.mockRestore();
  });

  // Requisito 4.1: más de 1000 elementos → 413 sin consultar la API
  test('responde 413 cuando aprobados tiene más de 1000 elementos', async () => {
    const codigos = Array.from({ length: 1001 }, (_, i) => `COD${String(i).padStart(4, '0')}`);

    const res = await request(app)
      .post('/habilitados')
      .send({ aprobados: codigos });

    expect(res.status).toBe(413);
    expect(res.body).toEqual({ error: 'la cantidad de códigos aprobados excede el límite permitido' });
    // La API no debe haber sido consultada (Requisito 5.1)
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  // Requisito 4.1: exactamente 1001 elementos → 413
  test('responde 413 cuando aprobados tiene exactamente 1001 elementos', async () => {
    const codigos = Array.from({ length: 1001 }, (_, i) => `A${String(i).padStart(5, '0')}`);

    const res = await request(app)
      .post('/habilitados')
      .send({ aprobados: codigos });

    expect(res.status).toBe(413);
    expect(res.body).toEqual({ error: 'la cantidad de códigos aprobados excede el límite permitido' });
  });

  // Requisito 4.1: exactamente 1000 elementos → se debe aceptar (pasa la validación de límite)
  test('acepta exactamente 1000 elementos (consulta la API)', async () => {
    mockCursosApi(fetchSpy);
    const codigos = Array.from({ length: 1000 }, (_, i) => `A${String(i).padStart(5, '0')}`);

    const res = await request(app)
      .post('/habilitados')
      .send({ aprobados: codigos });

    // No debe ser 413
    expect(res.status).not.toBe(413);
  });

  // Requisito 4.2: código con carácter inválido (< script >)
  test('responde 400 sin reflejar el valor cuando el código tiene caracteres inválidos', async () => {
    const res = await request(app)
      .post('/habilitados')
      .send({ aprobados: ['1INF30<script>'] });

    expect(res.status).toBe(400);
    expect(res.body).toEqual({ error: 'aprobados contiene un código inválido' });
    // El valor inválido no debe aparecer en la respuesta (Requisito 4.4)
    expect(JSON.stringify(res.body)).not.toContain('<script>');
    // La API no debe haber sido consultada
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  // Requisito 4.2: código vacío (no cumple ^[A-Za-z0-9]{1,20}$)
  test('responde 400 cuando aprobados contiene una cadena vacía', async () => {
    const res = await request(app)
      .post('/habilitados')
      .send({ aprobados: [''] });

    expect(res.status).toBe(400);
    expect(res.body).toEqual({ error: 'aprobados contiene un código inválido' });
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  // Requisito 4.2: código excede 20 caracteres
  test('responde 400 cuando un código excede 20 caracteres', async () => {
    const codigoLargo = 'A'.repeat(21);

    const res = await request(app)
      .post('/habilitados')
      .send({ aprobados: [codigoLargo] });

    expect(res.status).toBe(400);
    expect(res.body).toEqual({ error: 'aprobados contiene un código inválido' });
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  // Requisito 4.3: aprobados es una cadena de texto → 400 sin calcular resultados
  test('responde 400 y no devuelve cursos cuando aprobados es una cadena de texto', async () => {
    const res = await request(app)
      .post('/habilitados')
      .send({ aprobados: '1INF25' });

    expect(res.status).toBe(400);
    expect(res.body).toEqual({ error: 'aprobados debe ser un arreglo de códigos' });
    expect(Array.isArray(res.body)).toBe(false);
    // La API no debe haber sido consultada
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  // Requisito 4.4: ninguna respuesta de error expone rutas absolutas o stack traces
  test('las respuestas de error no exponen rutas absolutas ni stack traces', async () => {
    const casos = [
      { aprobados: null },
      { aprobados: '1INF25' },
      { aprobados: ['1INF30<script>'] },
    ];

    for (const body of casos) {
      const res = await request(app).post('/habilitados').send(body);
      const bodyStr = JSON.stringify(res.body);
      expect(bodyStr).not.toMatch(/[A-Za-z]:\\|\/home\/|Error:|stack|at Object|at Function/);
    }
  });
});

// ─── Normalización de códigos (mayúsculas y duplicados) ───────────────────────

describe('POST /habilitados — normalización de códigos', () => {
  let fetchSpy;

  beforeEach(() => {
    fetchSpy = jest.spyOn(global, 'fetch');
  });

  afterEach(() => {
    fetchSpy.mockRestore();
  });

  // Diseño: comparar con normalización a mayúsculas
  test('normaliza a mayúsculas: 1inf25 equivale a 1INF25 para exclusión de aprobados', async () => {
    mockCursosApi(fetchSpy);

    // Enviar en minúsculas; 1inf25 debe equivaler a 1INF25
    const res = await request(app)
      .post('/habilitados')
      .send({ aprobados: ['1inf25'] });

    expect(res.status).toBe(200);
    const ids = res.body.map((c) => c.id);
    // 1INF25 está aprobado (en minúsculas) → no debe aparecer
    expect(ids).not.toContain('1INF25');
    // 1INF30 requiere 1INF25 (aprobado vía minúsculas) → debe aparecer
    expect(ids).toContain('1INF30');
  });

  // Diseño: duplicados procesados una sola vez
  test('duplicados no causan errores y se procesan una sola vez', async () => {
    mockCursosApi(fetchSpy);

    const res = await request(app)
      .post('/habilitados')
      .send({ aprobados: ['1INF25', '1INF25', '1INF25'] });

    expect(res.status).toBe(200);
    const ids = res.body.map((c) => c.id);
    // 1INF25 está aprobado → no debe aparecer
    expect(ids).not.toContain('1INF25');
    // 1INF30 debe quedar habilitado
    expect(ids).toContain('1INF30');
  });

  // Diseño: duplicados entre minúsculas y mayúsculas se tratan como uno solo
  test('duplicados en distinto caso se tratan como un único código aprobado', async () => {
    mockCursosApi(fetchSpy);

    const res = await request(app)
      .post('/habilitados')
      .send({ aprobados: ['1INF25', '1inf25'] });

    expect(res.status).toBe(200);
    const ids = res.body.map((c) => c.id);
    // Con la normalización deben ser equivalentes
    expect(ids).not.toContain('1INF25');
    expect(ids).toContain('1INF30');
  });
});

// ─── Límite de tamaño del body (express.json limit) ──────────────────────────

describe('POST /habilitados — body demasiado grande (límite de express.json)', () => {
  // Sub-tarea: limitar el tamaño del body JSON mediante el middleware de Express.
  // Un body mayor a 100kb debe rechazarse con 413 y mensaje genérico seguro.
  test('responde 413 con JSON cuando el body excede el límite de 100kb', async () => {
    // JSON de más de 100kb (los códigos en sí son inválidos, pero el rechazo
    // debe ocurrir por tamaño en express.json, antes de la lógica de la ruta)
    const codigoEnorme = 'A'.repeat(120 * 1024); // ~120kb
    const body = JSON.stringify({ aprobados: [codigoEnorme] });

    const res = await request(app)
      .post('/habilitados')
      .set('Content-Type', 'application/json')
      .send(body);

    expect(res.status).toBe(413);
    expect(res.body).toEqual({ error: 'la solicitud excede el tamaño máximo permitido' });
    // La respuesta no debe exponer rutas, stack traces ni el valor recibido (Requisito 4.4)
    const bodyStr = JSON.stringify(res.body);
    expect(bodyStr).not.toMatch(/[A-Za-z]:\\|\/home\/|Error:|stack|at Object|at Function/);
    expect(bodyStr).not.toContain('A'.repeat(100));
  });

  // Un body por debajo del límite no debe rechazarse por tamaño
  test('acepta un body menor al límite de 100kb', async () => {
    const fetchSpy = jest.spyOn(global, 'fetch');
    mockCursosApi(fetchSpy);

    try {
      const res = await request(app)
        .post('/habilitados')
        .send({ aprobados: [] });

      expect(res.status).not.toBe(413);
    } finally {
      fetchSpy.mockRestore();
    }
  });
});

// ─── Requisito 5: calidad y previsibilidad (tiempos de respuesta) ─────────────

describe('POST /habilitados — Requisito 5: tiempo de respuesta ante solicitudes rechazadas', () => {
  // Requisito 5.1: solicitud rechazada por límite debe responder en < 1 s
  test('responde 413 en menos de 1 segundo con 5000 códigos', async () => {
    const codigos = Array.from({ length: 5000 }, (_, i) => `COD${String(i).padStart(4, '0')}`);
    const inicio = Date.now();

    const res = await request(app)
      .post('/habilitados')
      .send({ aprobados: codigos });

    const duracion = Date.now() - inicio;
    expect(res.status).toBe(413);
    expect(duracion).toBeLessThan(1000);
  });

  // Requisito 5.1: solicitud rechazada por código inválido debe responder en < 1 s
  test('responde 400 en menos de 1 segundo con código inválido', async () => {
    const inicio = Date.now();

    const res = await request(app)
      .post('/habilitados')
      .send({ aprobados: ['1INF30<script>'] });

    const duracion = Date.now() - inicio;
    expect(res.status).toBe(400);
    expect(duracion).toBeLessThan(1000);
  });
});
