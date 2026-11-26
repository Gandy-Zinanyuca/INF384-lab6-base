/**
 * Punto de entrada del servicio de cursos habilitados.
 *
 * El puerto se configura con la variable de entorno HABILITADOS_PORT
 * para no colisionar con la API de consulta de cursos (port 3000).
 */
const app = require('./app.habilitados');

const PORT = process.env.HABILITADOS_PORT || 3001;

app.listen(PORT, () => {
  console.log(`Servicio habilitados escuchando en http://localhost:${PORT}`);
});
