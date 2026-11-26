const request = require('supertest');
const express = require('express');
const manejoErrores = require('../src/middleware/errores');
const app = require('../src/app');

// App aislada para forzar un error no controlado
// sin depender de rutas de producción que fallen.
function crearAppConError(mensaje) {
  const appPrueba = express();
  appPrueba.get('/explota', () => {
    throw new Error(mensaje);
  });
  appPrueba.use(manejoErrores);
  return appPrueba;
}

describe('Middleware de manejo de errores (Requisito 3.1)', () => {
  test('un error no controlado responde 500 con un mensaje genérico y seguro', async () => {
    const res = await request(crearAppConError('fallo interno sensible')).get('/explota');

    expect(res.status).toBe(500);
    expect(res.body).toEqual({ error: 'error interno del servidor' });
    // La respuesta no debe filtrar detalles del error interno
    expect(JSON.stringify(res.body)).not.toContain('fallo interno sensible');
  });

  test('el middleware está montado al final en la app real', () => {
    const rutas = app._router.stack.filter((l) => l.name !== 'query' && l.name !== 'expressInit');
    const ultima = rutas[rutas.length - 1];
    expect(ultima.name).toBe('manejoErrores');
  });

  test('las rutas normales de la app siguen funcionando', async () => {
    const res = await request(app).get('/cursos?ciclo=6');
    expect(res.status).toBe(200);
  });
});
