# Trazabilidad

## Evidencias principales

- Repositorio: https://github.com/Gandy-Zinanyuca/INF384-lab6-base
- Commit que activó el run rojo: https://github.com/Gandy-Zinanyuca/INF384-lab6-base/commit/1966a45
- Run rojo — gate de cobertura: https://github.com/Gandy-Zinanyuca/INF384-lab6-base/actions/runs/45915907298
- Commit corregido: https://github.com/Gandy-Zinanyuca/INF384-lab6-base/commit/5d66872
- Run verde corregido: https://github.com/Gandy-Zinanyuca/INF384-lab6-base/actions/runs/45915125496
- Run verde anterior: https://github.com/Gandy-Zinanyuca/INF384-lab6-base/actions/runs/45914461496
- Artifact de cobertura verde: https://github.com/Gandy-Zinanyuca/INF384-lab6-base/actions/runs/45914461496/artifacts/15161402416

## Requisito → gate o test → evidencia

| Requisito | Verificación | Evidencia antes de la corrección | Evidencia después de la corrección | Gate bloquea/avisa y etapa |
| --- | --- | --- | --- | --- |
| 4.1 — Listas mayores a 1000: HTTP 413 sin procesar el resto | Tests: `responde 413 cuando aprobados tiene más de 1000 elementos`, `responde 413 cuando aprobados tiene exactamente 1001 elementos`, `responde 413 en menos de 1 segundo con 5000 códigos` | Test que reproduce el límite: https://github.com/Gandy-Zinanyuca/INF384-lab6-base/blob/5d66872/tests/habilitados.test.js#L402-L424 | Run verde: https://github.com/Gandy-Zinanyuca/INF384-lab6-base/actions/runs/45915125496 | Test; bloquea la aceptación si falla. La ruta rechaza antes de consultar la API. |
| 4.2 — Código inválido: HTTP 400 con mensaje seguro | Tests: `responde 400 sin reflejar el valor cuando el código tiene caracteres inválidos`, `responde 400 cuando aprobados contiene una cadena vacía`, `responde 400 cuando un código excede 20 caracteres` | Test que reproduce `1INF30<script>`: https://github.com/Gandy-Zinanyuca/INF384-lab6-base/blob/5d66872/tests/habilitados.test.js#L442-L476 | Run verde: https://github.com/Gandy-Zinanyuca/INF384-lab6-base/actions/runs/45915125496 | Test; bloquea la aceptación si falla. Validación antes de llamar a la API. |
| 4.3 — `aprobados` como texto: HTTP 400, sin resultados | Test: `responde 400 y no devuelve cursos cuando aprobados es una cadena de texto` | Test que reproduce el hallazgo: https://github.com/Gandy-Zinanyuca/INF384-lab6-base/blob/5d66872/tests/habilitados.test.js#L478-L490 | Run verde: https://github.com/Gandy-Zinanyuca/INF384-lab6-base/actions/runs/45915125496 | Test; bloquea la aceptación si falla. Validación antes de calcular cursos. |
| 4.4 — Errores sin rutas ni stack traces | Test: `las respuestas de error no exponen rutas absolutas ni stack traces` | Test que reproduce la exposición insegura: https://github.com/Gandy-Zinanyuca/INF384-lab6-base/blob/5d66872/tests/habilitados.test.js#L492-L508 | Run verde: https://github.com/Gandy-Zinanyuca/INF384-lab6-base/actions/runs/45915125496 | Test; bloquea la aceptación si falla. Respuesta genérica de Express/middleware. |
| 5.1 — Solicitudes inválidas: respuesta menor a 1 segundo | Tests: `responde 413 en menos de 1 segundo con 5000 códigos`, `responde 400 en menos de 1 segundo con código inválido` | Pruebas temporales: https://github.com/Gandy-Zinanyuca/INF384-lab6-base/blob/5d66872/tests/habilitados.test.js#L615-L640 | Run verde: https://github.com/Gandy-Zinanyuca/INF384-lab6-base/actions/runs/45915125496 | Test; bloquea la aceptación si falla. Validación rápida antes de consultar la API. |
| 6.1 — Sin vulnerabilidades altas o críticas en dependencias de producción | Gate SCA: `npm audit --omit=dev --audit-level=high` | La condición se prueba con el gate del pipeline. No se introdujo deliberadamente una vulnerabilidad real. | Run verde: https://github.com/Gandy-Zinanyuca/INF384-lab6-base/actions/runs/45915125496 | Bloquea después de `npm ci` y antes de las pruebas. Umbral: cero vulnerabilidades altas o críticas. |
| 6.2 — Sin secretos reales versionados | Gate Gitleaks sobre archivos actuales e historial completo | Configuración: https://github.com/Gandy-Zinanyuca/INF384-lab6-base/blob/5d66872/.gitleaks.toml | Run verde: https://github.com/Gandy-Zinanyuca/INF384-lab6-base/actions/runs/45915125496 | Bloquea antes de instalar dependencias y ejecutar pruebas. Umbral: cero secretos reales. |
| 6.3 — Cobertura de líneas mínima del 80 % | Gate Jest: `coverageThreshold.global.lines = 80` | Run rojo: https://github.com/Gandy-Zinanyuca/INF384-lab6-base/actions/runs/45915907298. Causa diagnosticada: el commit 1966a45 elevó temporalmente el umbral a 100 %, por encima de la cobertura alcanzada. | Run verde: https://github.com/Gandy-Zinanyuca/INF384-lab6-base/actions/runs/45915125496 | Bloquea después de las pruebas unitarias e integración. Umbral corregido: líneas >= 80 %. |

## Diagnóstico del run rojo

- Run rojo: https://github.com/Gandy-Zinanyuca/INF384-lab6-base/actions/runs/45915907298
- Commit rojo: https://github.com/Gandy-Zinanyuca/INF384-lab6-base/commit/1966a45
- Acción deliberada: subir temporalmente `coverageThreshold.global.lines` de 80 a 100.
- Resultado: el pipeline falla en el paso de ejecución de Jest con cobertura.
- Corrección: restaurar el umbral a 80 % y ejecutar nuevamente el pipeline.
- Evidencia verde posterior: https://github.com/Gandy-Zinanyuca/INF384-lab6-base/actions/runs/45915125496

## Cambios concretos a la propuesta de Kiro

| Documento | Qué propuso Kiro | Qué cambié | Por qué |
| --- | --- | --- | --- |
| requirements.md y tasks.md | Propuso documentar explícitamente el caso de los 27 cursos, incluidos códigos y cursos específicos. | Eliminé ese requisito/caso específico y dejé reglas generales verificables. | Evita acoplar el diseño a una instancia concreta y mantiene reutilizable el criterio de habilitación. |
| ci.yml y design.md | Propuso separar los controles, pero no detallaba por completo sus decisiones. | Documenté en `design.md` umbral, bloqueo/aviso, etapa y razón para SCA y secretos. | Permite distinguir cada gate y cumple E3. |

## Evidencia final

El último run de `main` debe quedar verde después de restaurar el umbral de cobertura a 80 %. El run rojo conservado permite mostrar que el gate detectó una regresión simulada sin incorporar vulnerabilidades ni secretos reales al repositorio.
