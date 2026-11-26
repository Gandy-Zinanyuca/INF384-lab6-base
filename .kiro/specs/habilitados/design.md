# Diseño: Consulta de cursos habilitados

## Visión general

API REST que permite determinar qué cursos puede llevar un alumno según los cursos que ya aprobó y los prerrequisitos de la malla curricular.

El alumno envía los códigos de los cursos aprobados mediante `POST /habilitados` y recibe un arreglo con los cursos que está habilitado para llevar.

El servicio utiliza la API de consulta de cursos existente como fuente de información, aprovechando los endpoints `GET /cursos` y `GET /cursos/:codigo`.

No se duplicará la lógica de consulta ni el almacenamiento de los cursos implementados en el servicio existente.

## Componentes

| Componente | Responsabilidad |
| --- | --- |
| `src/routes/habilitados.js` | Define `POST /habilitados`. Recibe los cursos aprobados y determina los cursos habilitados según sus prerrequisitos. |
| `src/services/cursos.js` | Consume la API de consulta de cursos existente para obtener los cursos y sus prerrequisitos. |
| `src/app.js` | Crea la aplicación Express, configura el middleware JSON y monta el router en `/habilitados`. |

## Contratos

`POST /habilitados` recibe los códigos de los cursos aprobados por el alumno:

    {
      "aprobados": ["1INF25", "1MAT10"]
    }

El servicio consulta la API de cursos existente para obtener la información necesaria y determinar qué cursos puede llevar el alumno.

Devuelve `200` con un arreglo de cursos habilitados:

    [
      {
        "id": "1INF30",
        "name": "Programación 3",
        "credits": 5.0,
        "cycle": 6,
        "type": "obligatorio"
      }
    ]

Un curso está habilitado cuando todos sus prerrequisitos están incluidos en el arreglo `aprobados`.

Los cursos que el alumno ya aprobó no deben aparecer en la respuesta.

Los cursos sin prerrequisitos se consideran habilitados, siempre que no hayan sido aprobados anteriormente.

El servicio debe utilizar los siguientes endpoints de la API existente:

- `GET /cursos`: obtiene la lista de cursos disponibles.
- `GET /cursos/:codigo`: obtiene el detalle de un curso, incluyendo sus prerrequisitos.

## Manejo de errores

| Caso | Respuesta |
| --- | --- |
| `aprobados` no es un arreglo o falta | `400 { "error": "aprobados debe ser un arreglo de códigos" }` |
| Algún elemento de `aprobados` no es una cadena | `400 { "error": "aprobados debe ser un arreglo de códigos" }` |
| Hay más de 1000 elementos | `413 { "error": "la cantidad de códigos aprobados excede el límite permitido" }` |
| Hay un código fuera de `^[A-Za-z0-9]{1,20}$` | `400 { "error": "aprobados contiene un código inválido" }` |
| El JSON está mal formado | `400 { "error": "cuerpo de la solicitud no es JSON válido" }` |
| Error al consultar la API de cursos | `502 { "error": "no se pudo consultar la información de cursos" }` |
| Error interno no controlado | `500 { "error": "error interno del servidor" }` |

Un arreglo `aprobados` vacío es válido.

Los códigos de cursos inexistentes enviados en `aprobados` no deben provocar errores internos.

Si la API de consulta de cursos no está disponible, el servicio debe manejar el error sin fallar inesperadamente.

## Decisiones para casos no definidos por la especificación original

| Caso | Decisión observable | Razón |
| --- | --- | --- |
| Falta `aprobados` o su valor es `null` | Responder `400` con `aprobados debe ser un arreglo de códigos` | Evita interpretar una entrada ausente como un arreglo vacío y obliga al cliente a enviar el contrato correcto. |
| `aprobados` es una cadena | Responder `400` con `aprobados debe ser un arreglo de códigos` | Impide el comportamiento incorrecto observado y evita procesar texto como una lista. |
| Un elemento no es una cadena | Responder `400` con `aprobados debe ser un arreglo de códigos` | Mantiene un tipo uniforme y permite rechazar la solicitud antes de comparar códigos. |
| Código vacío o con caracteres fuera de `^[A-Za-z0-9]{1,20}$` | Responder `400` con `aprobados contiene un código inválido` | Limita la entrada a identificadores seguros y evita reflejar HTML, scripts o caracteres de control. |
| Más de 1000 elementos | Responder `413` con `la cantidad de códigos aprobados excede el límite permitido` | Hace acotado el costo de validación y evita que listas grandes bloqueen el servicio. |
| Arreglo vacío | Responder `200` con únicamente los cursos sin prerrequisitos que no estén aprobados | Es una entrada válida que representa que el alumno aún no aprobó cursos. |
| Códigos inexistentes o duplicados | Ignorarlos para calcular habilitación y procesar duplicados una sola vez | Son datos legítimamente atípicos y no deben provocar fallos ni cambiar los prerrequisitos satisfechos. |
| Mayúsculas/minúsculas distintas en un código | Comparar identificadores con normalización exacta después de convertir a mayúsculas | Evita falsos negativos por diferencias de formato sin aceptar códigos con caracteres adicionales. |
| JSON mal formado o cuerpo vacío | Responder `400` con `{ "error": "cuerpo de la solicitud no es JSON válido" }` | La solicitud no contiene un objeto válido y no debe llegar a la lógica de cursos. |
| Error interno o error de la API de cursos | Responder `502` para indisponibilidad externa y `500` con mensaje genérico para errores internos | La respuesta debe distinguir dependencia externa sin exponer rutas, stack traces ni detalles de implementación. |

Los límites se aplican antes de consultar cursos o calcular prerrequisitos. Los valores recibidos no se incluyen en mensajes de error ni se registran sin sanitizar. La respuesta de error siempre usa JSON y no expone `C:\...`, nombres de módulos, variables internas ni stack traces.

## Estrategia de pruebas

- Tests de rutas con Supertest, uno o más por criterio de aceptación.
- Tests de `POST /habilitados` para verificar que se devuelvan los cursos cuyos prerrequisitos fueron aprobados.
- Tests para comprobar que los cursos ya aprobados no aparezcan en la respuesta.
- Tests para verificar que no se habiliten cursos cuando falta algún prerrequisito.
- Tests para verificar que los cursos sin prerrequisitos estén habilitados.
- Tests para validar las respuestas de error de `POST /habilitados`.
- Tests para comprobar que un arreglo vacío de cursos aprobados sea aceptado.
- Tests para verificar el consumo de `GET /cursos` y `GET /cursos/:codigo`.
- Tests para comprobar el comportamiento cuando la API de cursos no está disponible.

## Orden de validación

1. Verificar que el cuerpo sea un objeto JSON válido y que `aprobados` sea un arreglo de cadenas.
2. Si hay más de 1000 elementos, responder `413` antes de validar los elementos restantes o consultar la API.
3. Validar todos los elementos restantes con `^[A-Za-z0-9]{1,20}$` y responder `400` si alguno es inválido.
4. Normalizar los códigos duplicados con un `Set` y excluir de la respuesta los cursos aprobados.
5. Consultar los cursos disponibles y sus prerrequisitos solo después de superar las validaciones.

Este orden garantiza que una lista grande no espere por el procesamiento y evita que entradas maliciosas lleguen a consultas externas.

## Verificación de calidad y seguridad del repositorio

| Controles | Condición provocable | Resultado observable | Criterio de aprobación |
| --- | --- | --- | --- |
| Dependencias de producción | Ejecutar `npm audit --omit=dev` | Reporte de auditoría JSON o texto | Ninguna vulnerabilidad de severidad alta o crítica. |
| Secretos versionados | Ejecutar un escáner sobre el historial y los archivos actuales del repositorio | Resultado del escáner sin hallazgos reales | Cero claves privadas, tokens, contraseñas o credenciales expuestas. |
| Cobertura de líneas | Ejecutar Jest con el reporte de cobertura | Valor numérico de líneas cubiertas | Porcentaje mayor o igual a 80 %. |

Si una herramienta no está disponible en el entorno, se configurará en CI y el resultado se registrará como evidencia. Los secretos no se incluirán en los archivos de configuración ni en los logs de prueba; las variables sensibles deben provenir del entorno.

### Gates de CI

| Gate | Umbral medible | Comportamiento ante fallo | Etapa del pipeline | Razón |
| --- | --- | --- | --- | --- |
| Auditoría de dependencias de producción | Cero vulnerabilidades altas o críticas | Bloquea el despliegue | Después de instalar dependencias y antes de ejecutar pruebas | Impide publicar una versión con riesgos conocidos directos o transitivos en producción. |
| Detección de secretos | Cero secretos reales en archivos o historial versionado | Bloquea el despliegue | Antes de ejecutar pruebas y antes de construir la imagen | Evita la exposición de credenciales y facilita detener el incidente antes de desplegar. |
| Cobertura de líneas | Igual o superior al 80 % | Bloquea el despliegue | Después de las pruebas de integración y unitarias | Mantiene una medida mínima observable de regresión sin exigir cobertura de ramas no solicitada. |

Los tres gates son obligatorios. Los escaneos no deben generar alertas vacías ni publicar valores sensibles en los logs. Cada ejecución debe guardar el resultado del comando o escáner como evidencia del pipeline.

