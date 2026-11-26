# Requisitos: Consulta de cursos habilitados

## Introducción

Funcionalidad que permite a un alumno consultar los cursos que está habilitado para llevar según los cursos que ya aprobó.

El alumno enviará una lista con los códigos de los cursos aprobados y el sistema determinará qué cursos puede llevar, considerando los prerrequisitos de cada curso.

Para realizar esta funcionalidad, el nuevo servicio utilizará la API de consulta de cursos existente, que proporciona los siguientes endpoints:

- `GET /cursos`: permite obtener todos los cursos de la malla curricular.
- `GET /cursos/:codigo`: permite obtener el detalle de un curso, incluyendo sus prerrequisitos.

El nuevo servicio expondrá el endpoint `POST /habilitados`.

## Requisitos

### Requisito 1: Consultar cursos habilitados

**Historia de usuario:** Como alumno, quiero enviar los cursos que ya aprobé y recibir los cursos que puedo llevar, para planificar mi matrícula.

#### Criterios de aceptación

1.1 CUANDO el alumno solicite `POST /habilitados` enviando una lista de cursos aprobados, EL sistema DEBE devolver los cursos que está habilitado para llevar.

1.2 EL sistema DEBE utilizar la información de los cursos y sus prerrequisitos disponible en la API existente.

1.3 EL sistema DEBE considerar habilitado un curso cuando todos sus prerrequisitos se encuentren dentro de la lista de cursos aprobados por el alumno.

1.4 EL sistema NO DEBE incluir en la respuesta los cursos que el alumno ya aprobó.

1.5 EL sistema DEBE considerar habilitados los cursos que no tengan prerrequisitos, siempre que no hayan sido aprobados anteriormente.

1.6 EL sistema DEBE devolver los cursos habilitados con código, nombre, créditos, ciclo y tipo.

### Requisito 2: Validar los cursos aprobados

**Historia de usuario:** Como alumno, quiero que el sistema valide los cursos que envío, para obtener resultados correctos al consultar los cursos habilitados.

#### Criterios de aceptación

2.1 CUANDO el alumno envíe una solicitud a `POST /habilitados`, EL sistema DEBE recibir un objeto JSON con una propiedad `aprobados` que contenga un arreglo de códigos de cursos.

Ejemplo:

    {
      "aprobados": ["1INF25", "1MAT10"]
    }

2.2 SI la propiedad `aprobados` no existe o no es un arreglo, EL sistema DEBE responder HTTP 400 con un mensaje de error.

2.3 SI algún elemento de `aprobados` no es una cadena de texto, EL sistema DEBE responder HTTP 400 con un mensaje de error.

2.4 CUANDO el alumno envíe un arreglo vacío, EL sistema DEBE aceptar la solicitud y devolver los cursos que no tengan prerrequisitos.

2.5 SI el alumno envía códigos de cursos inexistentes, EL sistema NO DEBE generar errores internos.

### Requisito 3: Calidad del servicio

**Historia de usuario:** Como alumno, quiero un servicio confiable, para consultar los cursos que puedo llevar sin problemas.

#### Criterios de aceptación

3.1 EL sistema DEBE utilizar la API existente de consulta de cursos como fuente de información.

3.2 EL sistema DEBE evitar duplicar la lógica de consulta y almacenamiento de cursos que ya implementa el servicio existente.

3.3 EL sistema DEBE devolver las respuestas en formato JSON.

3.4 EL sistema DEBE manejar los errores de forma segura y utilizar los códigos de estado HTTP correspondientes.

3.5 EL sistema NO DEBE modificar la información original de los cursos.

### Requisito 4: Seguridad de las entradas y respuestas

4.1 CUANDO `aprobados` contenga más de 1000 códigos, EL sistema DEBE responder HTTP 413 con el cuerpo JSON `{ "error": "la cantidad de códigos aprobados excede el límite permitido" }` y sin procesar los elementos restantes.

4.2 CUANDO `aprobados` contenga un elemento que no cumpla con el patrón de código `^[A-Za-z0-9]{1,20}$`, EL sistema DEBE responder HTTP 400 con el cuerpo JSON `{ "error": "aprobados contiene un código inválido" }`, sin reflejar el valor recibido ni mostrar detalles internos.

4.3 CUANDO `aprobados` sea una cadena de texto en lugar de un arreglo, EL sistema DEBE responder HTTP 400 con el cuerpo JSON `{ "error": "aprobados debe ser un arreglo de códigos" }` y no DEBE calcular ni devolver resultados de cursos.

4.4 SI ocurre cualquier error controlado o no controlado al procesar la solicitud, EL sistema DEBE responder JSON con un código HTTP seguro y un mensaje genérico que no incluya rutas del servidor, variables internas ni stack traces.

### Requisito 5: Calidad y previsibilidad del servicio

**Historia de usuario:** Como alumno, quiero recibir una respuesta predecible incluso ante solicitudes grandes o inválidas, para usar el servicio sin esperas ni cambios inesperados.

5.1 CUANDO una solicitud sea rechazada por superar el límite de elementos o por contener datos inválidos, EL sistema DEBE enviar una respuesta HTTP observable en menos de 1 segundo, medida desde la recepción del cuerpo hasta el primer byte de la respuesta.

### Requisito 6: Calidad y seguridad del repositorio

6.1 CUANDO se analicen las dependencias de producción con `npm audit --omit=dev`, EL sistema DEBE finalizar sin vulnerabilidades de severidad alta o crítica.

6.2 CUANDO se revise el repositorio completo con una herramienta de detección de secretos, EL sistema NO DEBE contener secretos reales, claves privadas, tokens, contraseñas ni credenciales expuestas en archivos versionados.

6.3 CUANDO se ejecuten las pruebas automatizadas con medición de cobertura, EL porcentaje de líneas cubiertas DEBE ser mayor o igual al 80 %.

## Estrategia de pruebas

- Tests de rutas con Supertest, uno o más por criterio de aceptación.
- Tests para verificar que `POST /habilitados` devuelva los cursos cuyos prerrequisitos fueron aprobados.
- Tests para comprobar que los cursos ya aprobados no aparezcan en la respuesta.
- Tests para verificar que no se habiliten cursos cuando falta algún prerrequisito.
- Tests para comprobar que los cursos sin prerrequisitos estén habilitados.
- Tests para comprobar el comportamiento cuando el alumno envía un arreglo vacío.
- Tests para validar solicitudes con propiedades `aprobados` incorrectas.
- Tests para comprobar el comportamiento ante códigos de cursos inexistentes.
- Tests para verificar que el sistema responde con un código HTTP 413 y el mensaje de error correspondiente cuando se envían más de 1000 códigos en `aprobados`.
- Tests para verificar que el sistema responde con un código HTTP 400 y el mensaje de error correspondiente cuando `aprobados` contiene un código inválido.
- Tests para verificar que el sistema responde con un código HTTP 400 y el mensaje de error correspondiente cuando `aprobados` es una cadena de texto en lugar de un arreglo.
- Tests para verificar que el sistema maneja errores de forma segura y no expone información interna en las respuestas.
- Tests temporales para verificar que solicitudes con más de 1000 códigos o con datos inválidos respondan en menos de 1 segundo.
- Tests para verificar que `1INF30<script>` responda HTTP 400 sin reflejar el valor recibido ni exponer rutas o stack traces.
- Ejecutar `npm audit --omit=dev` y verificar que no existan vulnerabilidades con severidad alta o crítica.
- Ejecutar un escaneo de secretos sobre los archivos versionados y verificar que no se detecten credenciales reales.
- Ejecutar las pruebas con cobertura y verificar que el porcentaje de líneas sea mayor o igual a 80 %.