# CHANGELOG DE INTERVENCIONES DE IA

Registro trazable de cada intervención asistida por IA durante la ampliación y adaptación del proyecto del Parcial 02 al **Proyecto Final de Estructuras de Datos y Compiladores (FP34, Global University)**.

---

## Intervención 01 — Fase 0: Auditoría del proyecto base y Plan de Acción
- **Fecha:** 2026-12-05
- **Herramienta / Modelo:** Gemini (Antigravity)
- **Prompt aplicado:** Diagnóstico del código fuente del segundo parcial y apuntes en PDF para proponer un Plan de Acción ordenado orientado a maximizar los 100 puntos de la rúbrica, sin editar archivos en masa antes de confirmación.
- **Propósito:** Identificar qué funcionalidades del Proyecto Final ya estaban implementadas en el Parcial 02, detectar brechas técnicas/visuales y establecer un plan incremental por módulos.
- **Resultado:** Se auditaron `src/core/*`, `src/hooks/useExpressionEvaluator.ts`, `src/App.tsx`, `src/components/*` y `docs/especificacion/*`. Se detectó que la carpeta `ApuntesP3/` estaba vacía (sin PDFs aún) y se entregó el diagnóstico junto con el plan en 5 fases.
- **Ajustes realizados:** Ningún cambio de código en Fase 0 (respetando la regla de arranque obligatoria).

## Intervención 02 — Documentación del Plan de Acción y apertura de bitácora IA
- **Fecha:** 2026-12-05
- **Herramienta / Modelo:** Gemini (Antigravity)
- **Prompt aplicado:** Confirmación del plan de acción y solicitud de guardar registro documental del plan para mostrarlo el día de la presentación.
- **Propósito:** Dejar persistido el Plan de Acción oficial del Proyecto Final y crear la bitácora de trazabilidad `CHANGELOG_IA.md`.
- **Resultado:** Se crearon `docs/Plan_de_Accion_Proyecto_Final.md` (con diagnóstico, alcance estricto, plan de fases, preguntas clave para la docente y mapa de modificación en vivo) y `CHANGELOG_IA.md`.
- **Ajustes realizados:** Se definió la estrategia de configuración centralizada (`src/core/operators.ts`) con modo binario estricto por defecto (`allowUnarySign: false`) y conmutable para resolver de forma limpia la duda sobre signos unarios frente a operadores consecutivos.

## Intervención 03 — Fase 2: Ampliación del núcleo modular (`src/core/`)
- **Fecha:** 2026-12-05
- **Herramienta / Modelo:** Gemini (Antigravity)
- **Prompt aplicado:** Ampliar análisis léxico, sintáctico básico, operadores (`^` derecha a izquierda y `%` izquierda a derecha), árbol binario dinámico y evaluación controlada con pila real.
- **Propósito:** Cumplir estrictamente el alcance del Proyecto Final (FP34) manteniendo una tabla centralizada fácil de modificar en vivo durante la defensa.
- **Resultado:**
  - Se creó `src/core/operators.ts` como fuente única de verdad (`OPERATOR_TABLE`, `LEXER_RULES`, `PARSER_RULES`, `PRECEDENCE_SUMMARY`).
  - Se actualizaron `src/core/errors.ts`, `src/core/Token.ts`, `src/core/Lexer.ts`, `src/core/Parser.ts`, `src/core/evaluator.ts`, `src/core/format.ts`, `src/core/ExpressionTree.ts`, `src/core/storage.ts` y `src/core/index.ts`.
  - Se agregó `src/core/testCases.ts` con el catálogo base `CP01`–`CP14` y casos borde `B01`–`B05`.
- **Ajustes realizados:**
  - `Parser.ts` usa `Stack<number>` propio para balanceo de paréntesis, valida secuencialmente paréntesis vacíos, operadores consecutivos, operandos consecutivos y multiplicación implícita, y construye el árbol por precedencia/asociatividad directa desde `OPERATOR_TABLE`.
  - `evaluator.ts` agrega `MODULO_BY_ZERO`, `NON_EVALUABLE_RESULT`, traza `ERROR` ante `STACK_UNDERFLOW` y registra explícitamente `topAfter` e `isEmptyAfter` en cada paso.
  - `ExpressionTree.analyze()` separa resultados por fase (léxico, sintáctico, evaluación) para conservar tokens cuando solo falla la fase sintáctica y detener todo ante error léxico.

## Intervención 04 — Fases 3 y 4: Interfaz interactiva y suite de pruebas CP01–CP14
- **Fecha:** 2026-12-05
- **Herramienta / Modelo:** Gemini (Antigravity)
- **Prompt aplicado:** Actualizar la interfaz gráfica con tokens, estado de validaciones, ejecución interactiva de los 3 recorridos, estado explícito `TOP`/`IsEmpty`, catálogo CP01–CP14 y pruebas automatizadas.
- **Propósito:** Cubrir todos los elementos visuales e interactivos de la rúbrica de 45 pts y validar comportamiento en pruebas unitarias.
- **Resultado:**
  - Se creó `src/components/AnalysisBlock.tsx` (expresión original, estado de validaciones Léxico/Sintáctico/Evaluación, lista de tokens y resumen de precedencia).
  - Se actualizaron `src/hooks/useExpressionEvaluator.ts`, `src/components/TraversalsBlock.tsx` (botones "Ejecutar" para Preorden, Inorden y Posorden con resaltado animado en `TreeCanvas`), `src/components/StackVisualizer.tsx` (indicadores `TOP` e `IsEmpty()`), `src/components/Header.tsx` (identidad Proyecto Final FP34 + selectores `CP01`–`CP14` y casos borde) y `src/App.tsx` (badge de nodo actual + integración de `AnalysisBlock`).
  - Se reescribió `src/core/__tests__/core.test.ts` cubriendo `CP01`–`CP14`, precedencia/asociatividad y casos borde.
- **Ajustes realizados:** Se priorizó el resaltado de recorrido individual cuando el usuario ejecuta Preorden/Inorden/Posorden y se retorna automáticamente al resaltado de evaluación cuando ejecuta o avanza la pila.

## Intervención 05 — Fase 1 (cierre): Sincronización literal con PDFs oficiales en `ApuntesP3/`
- **Fecha:** 2026-12-05
- **Herramienta / Modelo:** Gemini (Antigravity)
- **Prompt aplicado:** Lectura de los apuntes oficiales recién copiados en `ApuntesP3/` (`Proyecto_Final_EDC_Global_University.pdf` y `Unidad_6_Introduccion_a_los_Compiladores_Apuntes_para_Estudiantes.pdf`) y diagnóstico del error de versión de Node.js al ejecutar `tsc`.
- **Propósito:** Alinear al 100% los nombres de tokens, la tabla oficial `CP01`–`CP14`, el recorrido inorden con agrupación legible y la capacidad de modificación en vivo descrita en la sección 11.1 del PDF oficial.
- **Resultado:**
  - En `src/core/operators.ts`, `src/core/Token.ts`, `src/core/Lexer.ts` y `src/core/Parser.ts`: se añadió `tokenName` diferenciado por operador (`SUMA`, `RESTA`, `MULTIPLICACIÓN`, `DIVISIÓN`, `POTENCIA`, `MÓDULO`), soporte nativo a `inputSymbol` de 1 o varios caracteres (permite cambiar `^` a `**` en 1 línea) y bandera `enabled` (permite deshabilitar `%` en 1 línea).
  - En `src/core/traversals.ts` y `src/core/ExpressionTree.ts`: se añadió `inordenConAgrupacion()` para coincidir exactamente con el ejemplo oficial `(5 + 3) ^ 2 % 10`.
  - En `src/core/testCases.ts` y `src/core/__tests__/core.test.ts`: se actualizaron `CP01`–`CP14` a los 14 casos exactos de la sección 8 del PDF oficial y se fijó `(5 + 3) ^ 2 % 10` como expresión inicial.
  - En `src/components/AnalysisBlock.tsx`: se muestra `Posición · Lexema · Token` diferenciando cada operador y paréntesis.
  - Se actualizó `docs/Plan_de_Accion_Proyecto_Final.md` con RF01–RF15, CP01–CP14, apartados 1–16 del documento técnico y recetas de modificación en vivo.
- **Ajustes realizados:** Se confirmó con la pág. 2 del PDF oficial que los operadores unarios no son obligatorios, validando el modo binario estricto.

## Intervención 06 — Fase 5: Redacción del borrador del Documento Técnico (16 apartados)
- **Fecha:** 2026-12-05
- **Herramienta / Modelo:** Gemini (Antigravity)
- **Prompt aplicado:** Redactar el borrador estructurado del documento técnico completo del Proyecto Final (FP34) con los 16 apartados obligatorios con base en el código fuente final, los apuntes en PDF de `ApuntesP3/`, CP01–CP14 y el historial de intervenciones IA.
- **Propósito:** Producir una base técnica directa, trazable y lista para revisión antes de incorporar capturas de pantalla y exportar a formato final (`.docx` / `.pdf`).
- **Resultado:** Se creó `docs/Documento_Tecnico_Proyecto_Final_Borrador.md` cubriendo los apartados 1 a 16 (portada, índice, introducción, objetivo, descripción y RF01–RF15, temas de Unidad 6 / Louden cap. 1, estructuras de datos, análisis léxico y sintáctico, matriz de reutilización, uso de IA con Claude y Gemini, prompts, adaptaciones antes/después, tablas CP01–CP14 + traza CP09 + casos límite, conclusiones y referencias).
- **Ajustes realizados:** Se restauraron conjuntamente `inordenConAgrupacion()` e `inordenParentizado()` en `src/core/traversals.ts` para garantizar consistencia total entre código fuente, pruebas y documento técnico.

## Intervención 07 — Cierre documental: imágenes de código, logo, evidencia real de pruebas, README y rama `Parcial3`
- **Fecha:** 2026-12-05
- **Herramienta / Modelo:** Gemini (Antigravity)
- **Prompt aplicado:** Adjuntar logo institucional, generar capturas estilizadas de código para el documento técnico, integrar la evidencia real de pruebas (Vitest 18/18 + Vite build), actualizar `README.md` con guía de capturas UI y publicar los cambios en la rama `Parcial3` en GitHub.
- **Propósito:** Dejar el repositorio listo para revisión final y merge seguro (conservando `main` como rollback).
- **Resultado:**
  - Se copiaron el logo institucional (`docs/img/logo_global_university.png`) y la captura verificada de terminal (`docs/img/evidencia_pruebas_vitest_build.jpg`).
  - Se generaron 5 capturas estilizadas del código fuente real (`docs/img/codigo_01_operadores.png` a `codigo_05_evaluador_pila.png`).
  - Se consolidó `docs/Documento_Tecnico_Proyecto_Final.md` con los 16 apartados completos, logo, imágenes de código y resultados reales aprobados de CP01–CP14.
  - Se actualizó `README.md` al Proyecto Final (FP34) con tabla exacta de las 4 capturas de UI por agregar.
  - Se añadió `ApuntesP3/` a `.gitignore` para no subir material local de clase al repositorio remoto.
- **Ajustes realizados:** Se verificaron los límites de línea exactos en cada captura de código antes de incrustarlas y se creó la rama `Parcial3` preservando `main` intacta.


## Intervención 08 — Rediseño con pestañas, identidad institucional y desglose detallado de Analizadores (Parcial 3)
- **Fecha:** 2026-12-07
- **Herramienta / Modelo:** Gemini (Antigravity)
- **Prompt aplicado:** Planificar e implementar mejoras en la rama `Parcial3`: mantener separación Front/Back, renombrar a *Analizador de Operaciones Aritméticas* con datos institucionales completos y licenciamiento, reestructurar la interfaz con el árbol más compacto a la izquierda y panel derecho con pestañas (`Analizador` | `Recorridos y Pila`) manteniendo fijos Resultado, Modo Tutor e Historial, desglosar en detalle el análisis léxico y sintáctico sin saturar la interfaz, optimizar tokens y documentar el código para estudio y defensa.
- **Propósito:** Facilitar la revisión académica de las fases de compilación (Unidad 6 / FP34), mejorar legibilidad sin saturación visual y dejar código comentado y guía de estudio para la defensa oral.
- **Resultado:**
  - **Núcleo (`src/core/`):** se creó `src/core/analysisDiagnostics.ts` (`describeToken`, `summarizeTokenCounts`, `resolveEvaluationValidation`), se añadió `tokenIndex` opcional a `TreeNode`, `tokenizeWithTrace()` a `Lexer.ts`, `parseWithReport()` a `Parser.ts` (reportando las 4 reglas sintácticas y pares de paréntesis) y se integraron `lexical` y `syntax` en `ExpressionTree.analyze()`.
  - **Separación Front/Back:** se extrajo `formatOperand()` a `src/core/format.ts` y `localStorage`/descarga `.txt` a `src/lib/browserStorage.ts`.
  - **Interfaz:** se actualizó `Header.tsx` (*Analizador de Operaciones Aritméticas*, Karina Patricia Ibarra Morales, Dra. Blanca Guadalupe Estrada Rentería, Facultad de Ingeniería, Licencia Educativa No Comercial con tooltip, secciones plegables `Casos de prueba analizador` y `Casos prueba borde`), `LICENSE`, `index.html`, `WorkspaceTabs.tsx` (barra `sticky` con indicador animado), layout `5 / 7` en `App.tsx`, micro-inspector hover/clic + vista `Chips | Tabla` + escalera de precedencia interactiva + checklist sintáctico en `AnalysisBlock.tsx`, estado de error léxico/sintáctico + resaltado cruzado en `TreeCanvas.tsx`, estado pendiente compacto en `ResultBlock.tsx` y lista contraíble en `HistoryBlock.tsx`.
  - **Pruebas y estudio:** se añadieron pruebas unitarias del diagnóstico léxico/sintáctico en `src/core/__tests__/core.test.ts` y se creó `docs/Guia_Estudio_Analizador.md`.
- **Ajustes realizados:** Se conservó el comportamiento estricto de RF04 (`analysis.tokens = []` ante error léxico) mientras `analysis.lexical.scannedTokens` y `errorItem` muestran exactamente dónde se detuvo el escáner; las explicaciones de tokens se derivan bajo demanda desde `OPERATOR_TABLE` para mantener tokens livianos y modificabilidad en vivo en 1 línea.
