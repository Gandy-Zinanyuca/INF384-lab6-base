# Plan de implementación: Consulta de cursos habilitados

- [x] 1. Configurar el nuevo servicio
  - Crear la estructura del proyecto Express.
  - Configurar `express.json()` para recibir solicitudes JSON.
  - Configurar la URL base de la API de consulta de cursos mediante una variable de entorno.
  - _Requisitos: 3.1, 3.2, 3.3_

- [x] 2. Integrar la API de consulta de cursos existente
  - Configurar la URL base de la API existente mediante una variable de entorno.
  - Verificar que el nuevo servicio pueda consumir `GET /cursos`.
  - Verificar que pueda consultar `GET /cursos/:codigo` para obtener los prerrequisitos.
  - Manejar los errores de comunicación con la API existente.
  - Tests para verificar la integración con ambos endpoints.
  - _Requisitos: 3.1, 3.2, 3.4_

- [x] 3. Implementar `POST /habilitados`
  - Crear la ruta en `src/routes/habilitados.js`.
  - Recibir el arreglo de códigos de cursos aprobados.
  - Validar que `aprobados` exista y sea un arreglo de cadenas antes de calcular resultados.
  - Rechazar cadenas, elementos no string, códigos que excedan el patrón permitido y arreglos mayores a 1000 elementos.
  - Normalizar duplicados y comparar los identificadores sin exponer el valor original en errores.
  - Obtener los cursos disponibles mediante la API existente.
  - Identificar los prerrequisitos de cada curso.
  - Excluir los cursos que el alumno ya aprobó.
  - Seleccionar los cursos cuyos prerrequisitos hayan sido aprobados.
  - Considerar habilitados los cursos que no tengan prerrequisitos.
  - Devolver el arreglo de cursos habilitados con código, nombre, créditos, ciclo y tipo.
  - Tests para verificar los criterios de aceptación.
  - _Requisitos: 1.1, 1.2, 1.3, 1.4, 1.5, 1.6, 2.4, 2.5, 3.1, 3.2, 3.3, 3.4, 4.1, 4.2, 4.3, 4.4, 5.1_

- [x] 4. Implementar el manejo seguro de errores y entradas
  - Validar que `aprobados` exista y sea un arreglo de cadenas; responder HTTP 400 con `{ "error": "aprobados debe ser un arreglo de códigos" }`.
  - Validar que el arreglo no supere los 1000 elementos; responder HTTP 413 con `{ "error": "la cantidad de códigos aprobados excede el límite permitido" }`.
  - Validar cada código con el patrón `^[A-Za-z0-9]{1,20}$`; responder HTTP 400 con `{ "error": "aprobados contiene un código inválido" }` sin reflejar el valor recibido.
  - Normalizar duplicados y procesar cada código una sola vez.
  - Ignorar códigos de cursos inexistentes sin generar errores internos.
  - Responder HTTP 502 cuando falle la comunicación con la API de cursos.
  - Implementar una respuesta HTTP 500 genérica para errores no controlados.
  - Limitar el tamaño del body JSON mediante el middleware de Express.
  - Evitar exponer rutas absolutas, nombres internos, variables o stack traces en las respuestas.
  - _Requisitos: 2.2, 2.3, 2.5, 3.4, 4.1, 4.2, 4.3, 4.4, 5.1_

- [x] 5. Configurar la aplicación y montar las rutas
  - Crear o configurar `src/app.js`.
  - Configurar `express.json()` para procesar solicitudes JSON.
  - Montar el router en `/habilitados`.
  - Verificar que las respuestas sean JSON.
  - Verificar que el servicio utilice la configuración de conexión de la API existente.
  - _Requisitos: 1.1, 3.1, 3.3_

- [x] 6. Ejecutar pruebas de integración
  - Probar el envío de cursos aprobados mediante `POST /habilitados`.
  - Verificar que se devuelvan únicamente los cursos habilitados.
  - Verificar que los cursos aprobados no aparezcan en la respuesta.
  - Verificar el comportamiento cuando faltan prerrequisitos.
  - Verificar que los cursos sin prerrequisitos estén habilitados.
  - Verificar el comportamiento con un arreglo vacío.
  - Verificar que los códigos inexistentes no generen errores internos.
  - Verificar el comportamiento cuando la API existente no está disponible.
  - Ejecutar todos los tests automatizados.
  - _Requisitos: 1.1, 1.2, 1.3, 1.4, 1.5, 1.6, 2.4, 2.5, 3.1, 3.2, 3.3, 3.4, 4.1, 4.2, 4.3, 4.4, 5.1_

- [x] 7. Verificar la seguridad del endpoint
  - Probar una solicitud con 5000 códigos válidos y verificar HTTP 413 en menos de 1 segundo, sin consultar la API de cursos.
  - Probar una solicitud con exactamente 1001 códigos válidos y verificar HTTP 413.
  - Probar `{"aprobados":"1INF25"}` y verificar HTTP 400 sin devolver cursos.
  - Probar `{"aprobados":["1INF30<script>"]}` y verificar HTTP 400 sin reflejar el valor recibido.
  - Probar solicitudes con elementos que no sean cadenas.
  - Probar solicitudes con códigos duplicados.
  - Probar códigos inexistentes.
  - Probar propiedades `aprobados` ausentes o con valor `null`.
  - Probar JSON mal formado.
  - Probar un error no controlado y verificar HTTP 500 con `{ "error": "error interno del servidor" }`.
  - Verificar que ninguna respuesta de error incluya rutas absolutas ni stack traces.
  - Verificar que las solicitudes rechazadas no consulten innecesariamente la API existente.
  - Ejecutar todos los tests automatizados.
  - _Requisitos: 2.2, 2.3, 2.5, 3.4, 4.1, 4.2, 4.3, 4.4, 5.1_

- [x] 8. Verificar calidad y seguridad del repositorio
  - Ejecutar `npm audit --omit=dev` y verificar que no existan vulnerabilidades altas ni críticas.
  - Ejecutar Gitleaks para detectar secretos en los archivos versionados y el historial Git.
  - Verificar que no existan credenciales reales expuestas.
  - Ejecutar Jest con reporte de cobertura y asegurar que las líneas cubiertas sean al menos el 80 %.
  - Configurar los gates de SCA y detección de secretos en `.github/workflows/ci.yml`.
  - Verificar que los gates bloqueen el pipeline cuando se incumplan sus umbrales.
  - Corregir los problemas detectados y volver a ejecutar el pipeline.
  - _Requisitos: 6.1, 6.2, 6.3_