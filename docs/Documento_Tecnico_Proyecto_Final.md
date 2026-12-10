<p align="center">
  <img src="img/logo_global_university.png" alt="Global University — Innovación & Sostenibilidad" width="380" />
</p>

# Documento Técnico — Proyecto Final (FP34)

**Institución:** Global University — Facultad de Ingeniería (Innovación & Sostenibilidad)  
**Carrera:** Ingeniería en Seguridad Tecnológica y Desarrollo de Software (Séptimo cuatrimestre)  
**Asignatura:** Estructuras de Datos y Compiladores · Clave **FP34**  
**Ciclo:** SEP26  
**Título del proyecto:** Analizador de Operaciones Aritméticas (análisis léxico, sintáctico, árboles binarios de expresión y pila LIFO)  
**Tipo de evaluación:** Proyecto Final (Evaluación práctica — 20% de la calificación final)  
**Docente:** Dra. Blanca Guadalupe Estrada Rentería  
**Estudiante:** Karina Patricia Ibarra Morales  
**Licenciamiento:** Licencia Educativa No Comercial (`LICENSE`)  
**Fecha:** Diciembre 2026

## Índice

1. Portada
2. Índice
3. Introducción
4. Objetivo
5. Descripción del proyecto
6. Temas desarrollados
7. Estructuras de datos
8. Análisis léxico
9. Análisis sintáctico y reglas gramaticales (BNF / EBNF)
10. Reutilización de código
11. Uso de inteligencia artificial
12. Prompts utilizados
13. Adaptación del código
14. Pruebas y evidencias
15. Conclusiones individuales
16. Referencias

## 3. Introducción

En el desarrollo de software y en el diseño de compiladores, evaluar correctamente una expresión aritmética exige transformar una cadena plana de caracteres en una representación estructurada capaz de preservar la jerarquía de operadores, la asociatividad y la agrupación. De acuerdo con los apuntes de la **Unidad 6 (Introducción a los Compiladores)** basados en Louden (cap. 1), el análisis de una entrada sigue una transformación progresiva: primero se reconocen las unidades léxicas (*tokens*), luego se valida y organiza su relación estructural en un árbol y finalmente se procesa esa representación con el apoyo de un manejador de errores.

El presente proyecto amplía la aplicación desarrollada durante el segundo parcial (construcción de árboles binarios de expresión, recorridos recursivos y evaluación con pila LIFO) para incorporar de manera explícita las fases iniciales de **análisis léxico básico** y **análisis sintáctico básico**, sumar los operadores de **potencia (`^`)** y **módulo (`%`)**, distinguir los errores por fase (léxicos, sintácticos y de evaluación) y estructurar el código de forma modular para permitir modificaciones en tiempo real durante la defensa técnica.

## 4. Objetivo

### Objetivo general
Ampliar y adaptar la aplicación web interactiva del segundo parcial para analizar léxica y sintácticamente expresiones aritméticas con enteros, decimales, paréntesis y operadores binarios (`+`, `-`, `*`, `/`, `^`, `%`), construir dinámicamente su Árbol Binario de Expresión, ejecutar sus tres recorridos recursivos y evaluar el resultado paso a paso mediante una Pila LIFO real sin utilizar `eval()` ni funciones equivalentes.

### Objetivos específicos
1. Clasificar gráficamente la secuencia de tokens reconocidos (`Posición`, `Lexema`, `Token`), diferenciando cada operador y ambos paréntesis, y deteniendo el flujo ante símbolos no reconocidos (p. ej., `@`).
2. Aplicar validaciones sintácticas básicas (entrada vacía, paréntesis balanceados/ubicados/no vacíos, operandos por operador binario, prohibición de operadores consecutivos, operandos consecutivos y multiplicación implícita).
3. Respetar estrictamente la precedencia y asociatividad obligatorias (`()`, `^` derecha a izquierda, `* / %` izquierda a derecha, `+ -` izquierda a derecha).
4. Controlar errores de evaluación aritmética (`/ 0`, `% 0`, pila insuficiente y resultados no evaluables) sin bloquear la aplicación.
5. Mantener un código fuente limpio, trazable y centralizado que facilite tanto la comprensión como la modificación en vivo durante la evaluación individual.

## 5. Descripción del proyecto

### 5.1. Flujo funcional obligatorio
La aplicación implementa de extremo a extremo el flujo establecido en la especificación oficial del Proyecto Final (`Proyecto_Final_EDC_Global_University.pdf`, sección 1.2):

```text
Expresión original → Análisis léxico (Tokens) → Análisis sintáctico básico → Árbol binario y 3 recorridos → Evaluación con pila LIFO → Resultado final / Error controlado
```

### 5.2. Alcance estricto
- **Incluido:** números enteros y de punto flotante de varios dígitos, omisión de espacios en blanco, paréntesis `( )`, operadores binarios `+`, `-`, `*`, `/`, `^` y `%`, árbol binario dinámico real, recorridos recursivos (Preorden, Inorden con agrupación y Posorden), pila real (`PUSH`, `POP`, `TOP/PEEK`, `IsEmpty`), visualización interactiva paso a paso, manejo de errores por fase e historial exportable `.txt`.
- **Excluido deliberadamente (fuera de alcance):** análisis semántico de tipos múltiples, tabla de símbolos para variables, autómatas finitos, generadores de compiladores, generación de código objeto y uso de `eval()`, `Function()` o librerías matemáticas externas.
- **Operadores unarios:** conforme a la sección 2 del documento oficial (*"Se requieren operadores binarios; no es obligatorio implementar operadores unarios"*), el analizador opera en modo binario estricto (`PARSER_RULES.allowUnarySign = false`), conmutable desde `src/core/operators.ts`.

### 5.3. Precedencia y asociatividad implementadas

| Prioridad | Elemento | Asociatividad / Regla | Ejemplo verificado |
| :---: | :---: | :--- | :--- |
| 1 | `( )` | Resolver primero la agrupación | `(8 + 2) * 3 = 30` |
| 2 | `^` | Derecha a izquierda | `2 ^ 3 ^ 2 = 2 ^ (3 ^ 2) = 512` |
| 3 | `*`, `/`, `%` | Izquierda a derecha | `(5 + 3) ^ 2 % 10 = 4`; `7 / 2 = 3.5` |
| 4 | `+`, `-` | Izquierda a derecha | `20 - 8 / 2 = 16` |

### 5.4. Cumplimiento de requerimientos funcionales (RF01–RF15)

| ID | Requerimiento | Origen | Implementación principal |
| :---: | :--- | :---: | :--- |
| RF01 | Capturar expresiones desde la interfaz gráfica | Reutilizar | `src/components/Header.tsx` |
| RF02 | Identificar y clasificar tokens diferenciados | Nuevo | `src/core/Lexer.ts`, `src/core/operators.ts` |
| RF03 | Mostrar gráficamente los tokens | Nuevo | `src/components/AnalysisBlock.tsx` |
| RF04 | Detectar símbolos no reconocidos y detener flujo | Nuevo | `src/core/Lexer.ts`, `src/core/ExpressionTree.ts` |
| RF05 | Validar la estructura de la expresión | Adaptar | `src/core/Parser.ts` |
| RF06 | Distinguir errores léxicos y sintácticos | Nuevo | `src/core/errors.ts`, `src/components/AnalysisBlock.tsx` |
| RF07 | Incorporar potencia (`^`) y módulo (`%`) | Nuevo | `src/core/operators.ts` |
| RF08 | Respetar precedencia, asociatividad y agrupación | Adaptar | `src/core/Parser.ts`, `src/core/operators.ts` |
| RF09 | Construir y visualizar árbol dinámico | Reutilizar | `src/core/Node.ts`, `src/components/TreeCanvas.tsx` |
| RF10 | Realizar y visualizar los 3 recorridos recursivos | Reutilizar / Adaptar | `src/core/traversals.ts`, `src/components/TraversalsBlock.tsx` |
| RF11 | Evaluar mediante pila real | Adaptar | `src/core/Stack.ts`, `src/core/evaluator.ts` |
| RF12 | Mostrar `PUSH`, `POP`, `TOP`, `IsEmpty` y pasos | Reutilizar / Adaptar | `src/components/StackVisualizer.tsx`, `src/components/TutorPanel.tsx` |
| RF13 | Mostrar resultados parciales y finales | Reutilizar | `src/components/ResultBlock.tsx`, `src/components/TreeCanvas.tsx` |
| RF14 | Controlar errores de evaluación aritmética | Adaptar | `src/core/evaluator.ts`, `src/core/operators.ts` |
| RF15 | Reiniciar y procesar nuevas expresiones | Reutilizar | `src/components/PlaybackControls.tsx`, `src/components/Header.tsx` |

## 6. Temas desarrollados

El proyecto integra directamente los contenidos estudiados en las unidades de estructuras de datos y en la **Unidad 6: Introducción a los Compiladores** (`Unidad_6_Introduccion_a_los_Compiladores_Apuntes_para_Estudiantes.pdf`):

1. **Etapa inicial de un compilador (Análisis):** Separación lógica entre lectura de caracteres (`Lexer`), validación estructural y construcción jerárquica (`Parser`) y ejecución/evaluación posterior, reflejando el esquema de fases de Louden (cap. 1, figs. 1.1 y 1.3).
2. **Reglas gramaticales, BNF y EBNF (Louden, cap. 3):** Definición de un lenguaje libre de contexto no ambiguo $G = (T, N, P, S)$ organizado en niveles de precedencia (`exp`, `term`, `pot`, `factor`), donde la repetición `{ ... }` modela asociatividad izquierda (`+`, `-`, `*`, `/`, `%`) y la recursión derecha `[ "^" pot ]` modela asociatividad derecha para la potencia (`^`).
3. **Distinción entre fases y gestión de errores:** Diferenciación práctica entre:
   - *Error léxico:* carácter fuera del alfabeto (`5 @ 3`), detectado antes de construir cualquier estructura.
   - *Error sintáctico:* secuencia de tokens mal estructurada (`8 + * 2`, `(5 + 3`, `()`), donde los tokens existen pero la estructura es inválida.
   - *Error de ejecución/evaluación:* expresión bien formada cuya operación resulta indefinida al evaluarse (`10 / 0`, `10 % 0`, desbordamiento numérico). Siguiendo los apuntes de Unidad 6 (p. 13), un programa/expresión puede superar el análisis sin errores y aun así fallar en tiempo de ejecución; por ello estos casos se clasifican explícitamente como **errores de evaluación**, nunca como errores semánticos.
4. **Árbol Binario de Expresión (AST aritmético):** Representación jerárquica donde los nodos internos contienen operadores y las hojas contienen operandos numéricos, eliminando la necesidad de almacenar paréntesis como nodos.
5. **Recorridos recursivos y notaciones:** Preorden (prefija), Inorden con agrupación (infija) y Posorden (posfija / RPN).
6. **Pila (Stack LIFO):** Evaluación lineal del recorrido Posorden respetando estrictamente la extracción en orden inverso para operadores no conmutativos (`-`, `/`, `%`, `^`): primer `POP` = operando derecho, segundo `POP` = operando izquierdo.

## 7. Estructuras de datos

Toda la capa lógica reside en `src/core/` en TypeScript estricto sin dependencias de React ni del DOM:

| Estructura | Archivo | Diseño e implementación | Justificación |
| :--- | :--- | :--- | :--- |
| **Token** | `src/core/Token.ts` | Objeto inmutable `{ type, tokenName, operator?, lexeme, position }` almacenado en arreglo secuencial `Token[]`. | Desacopla el análisis sintáctico de la cadena original, conserva columna para diagnóstico y distingue cada operador (`SUMA`, `POTENCIA`, etc.). |
| **Tabla de operadores** | `src/core/operators.ts` | Diccionario `OPERATOR_TABLE` con `inputSymbol`, `enabled`, `tokenName`, `glyph`, `precedence`, `associativity` y `evaluate`. | Centraliza reglas de negocio en un solo archivo; permite modificar operadores o precedencia en vivo sin dispersar cambios. |
| **Nodo y Árbol Binario** | `src/core/Node.ts`, `src/core/ExpressionTree.ts` | Clase `TreeNode` (`id`, `info`, `izq`, `der`) implementando `INode<NodeInfo>`. `ExpressionTree` encapsula raíz, tokens y recorridos. | Modela jerárquicamente precedencia y asociatividad con referencias reales a subárboles izquierdo y derecho. |
| **Pila LIFO enlazada** | `src/core/Stack.ts` | Clase genérica `Stack<T>` respaldada por lista simplemente enlazada (`StackCell<T>`), implementando `IStack<T>`: `push`, `pop`, `peek`/`top`, `isEmpty`, `size`. | Garantiza acceso estricto por el tope en tiempo $O(1)$ real. Se utiliza tanto en la evaluación en posorden como en la verificación de paréntesis del `Parser`. |
| **Recorridos recursivos** | `src/core/traversals.ts` | Funciones recursivas `preorden`, `inorden`, `posorden`, `inordenConAgrupacion`, `inordenParentizado` y `altura`. | Visitan todos los nodos en $O(n)$ produciendo las tres notaciones estándar y la agrupación mínima fiel al árbol. |

## 8. Análisis léxico

Implementado en `src/core/Lexer.ts` apoyado por `src/core/operators.ts`:

- **Entrada:** cadena de caracteres (`source`).
- **Proceso:** recorre carácter por carácter con puntero `position`:
  1. Ignora espacios en blanco (` `, `\t`, `\n`, `\r`), sin exigir separación obligatoria entre tokens.
  2. Agrupa secuencias contiguas de dígitos y punto decimal en un único literal `NÚMERO` (rechaza formatos inválidos como `1.2.3`, `5.` o `.` con `INVALID_NUMBER`).
  3. Reconoce operadores habilitados en `OPERATOR_TABLE` mediante coincidencia más larga (`getEnabledOperators()`), soportando tanto operadores de 1 carácter (`+`, `-`, `*`, `/`, `^`, `%`) como símbolos multi-carácter en defensa en vivo (p. ej., cambiar `^` a `**`).
  4. Identifica `(` como `PARÉNTESIS_APERTURA` y `)` como `PARÉNTESIS_CIERRE`.
  5. Ante cualquier símbolo fuera del alfabeto permitido (como `@` en `5 @ 3`), lanza inmediatamente `ExpressionError('INVALID_CHARACTER')` de fase `LEXICAL`, impidiendo que el flujo pase al análisis sintáctico.

### Ejemplo de clasificación (`12+3^2`)

| Posición | Lexema | Token | Columna |
| :---: | :---: | :--- | :---: |
| 1 | `12` | `NÚMERO` | 1 |
| 2 | `+` | `SUMA` | 3 |
| 3 | `3` | `NÚMERO` | 4 |
| 4 | `^` | `POTENCIA` | 5 |
| 5 | `2` | `NÚMERO` | 6 |

![Implementación del analizador léxico en src/core/Lexer.ts](img/codigo_02_lexer.png)

Adicionalmente, el módulo `src/core/analysisDiagnostics.ts` implementa la función `describeToken()`, que deriva bajo demanda la explicación de cada token (categoría, precedencia y motivo de clasificación) directamente desde `OPERATOR_TABLE`, manteniendo livianos los objetos `Token`.

![Diagnóstico léxico bajo demanda en src/core/analysisDiagnostics.ts](img/codigo_07_diagnostico_tokens.png)

## 9. Análisis sintáctico y reglas gramaticales (BNF / EBNF)

Implementado en `src/core/Parser.ts` mediante validación secuencial de reglas básicas y construcción del árbol binario dirigida por precedencia (sin generadores externos ni autómatas finitos):

### 9.1. Reglas gramaticales del lenguaje (BNF / EBNF)
La estructura válida de las expresiones sigue una **gramática libre de contexto no ambigua** $G = (T, N, P, S)$ con terminales $T = \{\text{NÚMERO}, +, -, *, /, \text{\textasciicircum}, \%, (, )\}$, no terminales $N = \{\text{exp}, \text{term}, \text{pot}, \text{factor}\}$ y símbolo inicial $S = \text{exp}$:

```ebnf
exp    ::= term   { ("+" | "-") term }
term   ::= pot    { ("*" | "/" | "%") pot }
pot    ::= factor [ "^" pot ]
factor ::= NÚMERO | "(" exp ")"
```

- **Precedencia sin ambigüedad:** los operadores de menor prioridad (`+`, `-`) se ubican en el nivel superior (`exp`) para quedar cerca de la raíz (evaluarse al final), mientras que `*`, `/`, `%`, `^` y los paréntesis `( )` descienden hacia las hojas (evaluarse primero).
- **Asociatividad:** la repetición `{ op siguiente }` modela asociatividad izquierda (`+ - * / %`), equivalente a recursividad izquierda en BNF; la recursión derecha `[ "^" pot ]` modela asociatividad derecha para la potencia (`2 ^ 3 ^ 2 = 2 ^ (3 ^ 2) = 512`).
- **Correspondencia directa con el código:** en `src/core/Parser.ts`, los niveles `exp`, `term` y `pot` se ejecutan mediante `parsePrecedence(minPrecedence)` consultando `OPERATOR_TABLE`, y la regla `factor ::= NÚMERO | "(" exp ")"` corresponde directamente a `parsePrimary()`.

### 9.2. Validaciones estructurales previas
1. **Expresión vacía (`assertNotEmpty`):** si la lista de tokens está vacía (`""` o solo espacios), emite `EMPTY_INPUT`.
2. **Paréntesis balanceados y ubicados (`assertBalancedParentheses`):** emplea una instancia real de `Stack` apilando posiciones de `(` y desapilando en `)`, registrando los pares emparejados y su profundidad. Detecta cierres sin apertura (`5 + 3)`, `)(`) y aperturas sin cierre (`(5 + 3`).
3. **Transiciones entre tokens (`assertValidTokenSequence`):** verifica reglas de adyacencia:
   - Inicio o cierre con operador binario (`* 5`, `5 +`) → `MISSING_OPERAND`.
   - Paréntesis vacíos (`()`) → `EMPTY_PARENTHESES`.
   - Operador inmediatamente después de `(` o antes de `)` → `MISSING_OPERAND`.
   - Operadores consecutivos (`8 + * 2`, `5 + * 3`, `5++3`) → `CONSECUTIVE_OPERATORS`.
   - Operandos consecutivos (`5 3`) o multiplicación implícita (`5(3 + 2)`, `(5)(3)`) → `CONSECUTIVE_OPERANDS`.

![Validación de paréntesis con Stack y reglas de secuencia en src/core/Parser.ts](img/codigo_06_parser_validaciones.png)

### 9.3. Construcción del árbol por precedencia y asociatividad
La función `parsePrecedence(minPrecedence)` consulta dinámicamente `OPERATOR_TABLE`:
- Para operadores **asociativos a la izquierda** (`+`, `-`, `*`, `/`, `%`), el subárbol derecho exige `precedence + 1`, agrupando `a - b - c` como `(a - b) - c`.
- Para operadores **asociativos a la derecha** (`^`), el subárbol derecho exige `precedence`, agrupando `2 ^ 3 ^ 2` como `2 ^ (3 ^ 2)`.
- Los paréntesis reinician `minPrecedence = 1` en `parsePrimary()`, otorgándoles máxima prioridad estructural.

![Reglas gramaticales EBNF, precedencia y factor en src/core/Parser.ts](img/codigo_03_parser.png)

### 9.4. Flujo por fases con conservación de diagnósticos
`ExpressionTree.analyze(source)` separa léxico y sintaxis: si falla la fase léxica, detiene las fases posteriores (`skipped`) conservando la traza del carácter inválido para el panel Analizador; si el léxico es válido y falla la sintaxis (p. ej., CP12: `(5 + 3`), conserva visibles los tokens reconocidos y marca la regla infringida en el checklist sintáctico.

## 10. Reutilización de código

### 10.1. Origen de los módulos del proyecto

| Componente / Archivo | Clasificación | Detalle |
| :--- | :---: | :--- |
| `src/core/Node.ts`, `src/core/Stack.ts`, `src/core/contracts.ts` | **Reutilizado (Parcial 2)** | Nodos dinámicos `TreeNode` y pila LIFO enlazada `Stack<T>` intactos en su contrato base. |
| `src/components/TreeCanvas.tsx`, `PanZoom.tsx`, `ResultBlock.tsx`, `TutorPanel.tsx`, `PlaybackControls.tsx`, `HistoryBlock.tsx`, `Tooltip.tsx`, `Section.tsx`, `src/lib/treeLayout.ts` | **Reutilizado (Parcial 2)** | Lienzo SVG del árbol, controles paso a paso, Modo Tutor, resultados parciales e historial descargable `.txt`. |
| `src/core/Lexer.ts`, `Parser.ts`, `Token.ts`, `errors.ts`, `evaluator.ts`, `traversals.ts`, `ExpressionTree.ts`, `format.ts`, `storage.ts` | **Adaptado** | Ampliados para tokens diferenciados, `^` (der→izq), `%` (izq→der), errores por fase, `% 0`, `NON_EVALUABLE_RESULT` e `inordenConAgrupacion()`. |
| `src/hooks/useExpressionEvaluator.ts`, `src/components/Header.tsx`, `TraversalsBlock.tsx`, `StackVisualizer.tsx`, `src/App.tsx` | **Adaptado** | Integración de tokens, estado de validaciones, ejecución animada de los 3 recorridos, indicadores `TOP`/`IsEmpty` y catálogo CP01–CP14. |
| `src/core/operators.ts`, `src/core/analysisDiagnostics.ts`, `src/core/testCases.ts`, `src/lib/browserStorage.ts`, `src/components/AnalysisBlock.tsx`, `src/components/WorkspaceTabs.tsx`, `docs/Plan_de_Accion_Proyecto_Final.md`, `CHANGELOG_IA.md` | **Nuevo (Proyecto Final)** | Diccionario centralizado de operadores, diagnósticos léxico/sintácticos bajo demanda, casos oficiales CP01–CP14, adaptador de almacenamiento, panel Analizador con micro-inspector, pestañas y documentación trazable. |

### 10.2. Bibliotecas y dependencias externas

| Paquete | Uso en el proyecto | Licencia |
| :--- | :--- | :---: |
| `react` / `react-dom` | Renderizado reactivo de la interfaz web | MIT |
| `typescript` | Tipado estricto de estructuras y contratos | Apache-2.0 |
| `vite` / `@vitejs/plugin-react` | Servidor de desarrollo y empaquetado | MIT |
| `tailwindcss` / `@tailwindcss/vite` | Estilos del sistema visual nórdico | MIT |
| `framer-motion` | Animaciones de pila (`PUSH`/`POP`) y resaltado de nodos | MIT |
| `lucide-react` | Iconografía minimalista de controles | ISC |
| `vitest` | Ejecución de pruebas unitarias automatizadas | MIT |

*Nota:* Ninguna biblioteca externa realiza análisis léxico, sintáctico ni evaluación matemática; toda la lógica algorítmica es propia.

## 11. Uso de inteligencia artificial

Conforme a las secciones 9 y 10.1 del documento oficial, se documenta de forma transparente el apoyo de herramientas de inteligencia artificial sin exponer datos internos ni sensibles:

| Etapa | Herramienta / Modelo | Propósito | Verificación y ajustes humanos |
| :--- | :--- | :--- | :--- |
| **Proyecto base (Parcial 02)** | Claude (especificación en `docs/especificacion/1_Prompt_Maestro.md`) | Diseño inicial de la arquitectura React + TypeScript, núcleo `src/core/` (`+`, `-`, `*`, `/`), sistema visual nórdico y Modo Tutor. | Revisión funcional de recorridos, orden de `POP` en resta/división y validación contra los 7 casos críticos del Parcial 02. |
| **Fase 0 — Auditoría y Plan (Proyecto Final)** | Gemini (Antigravity) | Auditar el proyecto del Parcial 02 contra los requisitos de FP34 y redactar el Plan de Acción antes de editar código. | Validación del alcance, confirmación del plan y persistencia en `docs/Plan_de_Accion_Proyecto_Final.md`. |
| **Fases 2–4 — Núcleo, UI y Pruebas** | Gemini (Antigravity) | Crear `operators.ts`, adaptar `Lexer`, `Parser`, `evaluator`, `AnalysisBlock`, `TraversalsBlock`, `StackVisualizer` y suite `core.test.ts`. | Verificación de precedencia/asociatividad, solución de incompatibilidad de Node.js en entorno local y ejecución real de 18/18 pruebas. |
| **Fase 1 (cierre) — Sincronización con PDFs** | Gemini (Antigravity) | Cotejar los apuntes oficiales y alinear nombres de tokens (`SUMA`, `POTENCIA`, etc.), tabla exacta CP01–CP14 y soporte multi-carácter/habilitación para defensa en vivo. | Verificación línea por línea contra `Proyecto_Final_EDC_Global_University.pdf` (págs. 2–10). |
| **Fase 5 — Redacción técnica y documentación** | Gemini (Antigravity) | Redactar el Documento Técnico completo (16 apartados), generar capturas estilizadas de fragmentos de código, actualizar `README.md` y mantener `CHANGELOG_IA.md`. | Revisión académica integral y validación de evidencias reales en terminal y navegador. |
| **Intervención 08 — Pestañas y diagnósticos detallados** | Gemini (Antigravity) | Reorganizar la interfaz en pestañas (`Analizador` / `Recorridos y Pila`) con bloques fijos, detallar léxico y sintáctico sin saturar (`analysisDiagnostics.ts`) y sumar pruebas de diagnóstico. | Revisión visual de la interfaz nórdica, ejecución de 21/21 pruebas Vitest y build limpio. |

*Componentes sin intervención directa de IA en esta ampliación:* `src/core/Stack.ts`, `src/core/Node.ts`, `src/core/contracts.ts`, `src/lib/treeLayout.ts`, `src/components/PanZoom.tsx`, `src/components/TreeCanvas.tsx` y `src/components/ResultBlock.tsx` se conservaron reutilizados del segundo parcial.

## 12. Prompts utilizados

Resumen fiel de las instrucciones reales aplicadas (registro completo en `CHANGELOG_IA.md`):

1. **Prompt Base (Parcial 02 — `docs/especificacion/1_Prompt_Maestro.md`):**
   > *«Actúa como un Arquitecto de Software y Diseñador UX/UI... Desarrolla una Single Page Application (React + TypeScript + Tailwind CSS) en 3 fases: Core Lógico puro (`Lexer`, `Parser`, `Node`, `Stack` sin `eval()`), Interfaz Visual nórdica con tooltips y gestión de estado paso a paso con manejo controlado de errores.»*
2. **Prompt Fase 0 (Diagnóstico y Plan de Acción — Proyecto Final):**
   > *«Actúa como ingeniero de software especializado en estructuras de datos y analizadores de expresiones. Amplía y adapta mi proyecto del segundo parcial para cumplir el Proyecto Final (FP34)... Primero lee el código del segundo parcial y los apuntes en PDF. Entrégame un resumen conciso de qué ya existe y qué falta, y propón un Plan de Acción ordenado para maximizar los 100 puntos de la rúbrica. Espera mi confirmación antes de modificar código en masa.»*
3. **Prompt Fases 2–4 (Confirmación y persistencia del plan):**
   > *«Confirmo el plan; guarda registro del plan de acción como documentación para mostrarla el día de la presentación y procede con la implementación modular, pruebas CP01–CP14 y `CHANGELOG_IA.md`.»*
4. **Prompt Sincronización con PDFs y diagnóstico de entorno:**
   > *«Ya copié los apuntes oficiales. Además reporto el error `SyntaxError: Unexpected string` al ejecutar `npm run typecheck` (`tsc`).»*
5. **Prompt Fase 5 (Documento técnico, evidencias y actualización de README):**
   > *«Actúa como redactor técnico de ingeniería de software. Con base en el código fuente final, los apuntes en PDF, los resultados de pruebas (CP01 a CP14 y casos límite) y el registro de intervenciones, redacta el documento técnico completo con los 16 apartados obligatorios, adjunta el logo institucional y capturas estilizadas del código, actualiza el README y sube la rama `Parcial3`.»*
6. **Prompt Revisión Final (Pestañas, desglose léxico/sintáctico y optimización de tokens):**
   > *«Renombrar a Analizador de Operaciones Aritméticas con datos institucionales y licenciamiento; separar el panel derecho en pestañas (Analizador y Recorridos y Pila) manteniendo fijos Resultado, Modo Tutor e Historial; detallar qué detecta el análisis léxico y sintáctico y por qué sin saturar la interfaz, y optimizar tokens.»*

## 13. Adaptación del código

Principales transformaciones aplicadas sobre la base del Parcial 02 y su justificación técnica:

### 13.1. Centralización de operadores y soporte para defensa en vivo
- **Antes (Parcial 02 — `src/core/Token.ts`):** arreglo fijo de 4 operadores (`['+', '-', '*', '/']`) y lógica repartida entre `Lexer.ts`, `Parser.ts`, `evaluator.ts` y `format.ts`.
- **Después (Proyecto Final — `src/core/operators.ts`):** tabla única `OPERATOR_TABLE` que concentra `inputSymbol`, `enabled`, `tokenName`, `glyph`, `precedence`, `associativity` y `evaluate` para `+`, `-`, `*`, `/`, `^`, `%`.
- **Justificación:** permite cambiar `^` por `**` o deshabilitar `%` en una sola línea durante la defensa en tiempo real (sección 11.1 del PDF oficial) sin duplicar lógica.

![Tabla central de operadores en src/core/operators.ts](img/codigo_01_operadores.png)

### 13.2. Recorrido inorden con agrupación mínima
- **Antes (`src/core/traversals.ts`):** `inordenParentizado` rodeaba todas las subexpresiones con paréntesis externos.
- **Después:** se conserva `inordenParentizado` y se incorpora `inordenConAgrupacion()`, que inserta paréntesis solo donde lo exigen la precedencia o la asociatividad (para `(5 + 3) ^ 2 % 10` devuelve exactamente `(5 + 3) ^ 2 % 10`).

![Recorridos recursivos e Inorden con agrupación en src/core/traversals.ts](img/codigo_04_recorridos.png)

### 13.3. Evaluación con pila LIFO y manejo ampliado de errores
- **Antes (`src/core/evaluator.ts`):** solo controlaba `DIVISION_BY_ZERO` y `MALFORMED_TREE`.
- **Después:** se agregan `MODULO_BY_ZERO`, `NON_EVALUABLE_RESULT`, registro de paso `ERROR` ante `STACK_UNDERFLOW` y exposición explícita de `topAfter` e `isEmptyAfter` en cada paso de la traza.

![Evaluación en posorden con pila LIFO en src/core/evaluator.ts](img/codigo_05_evaluador_pila.png)

### 13.4. Ampliación de la interfaz gráfica
- **Layout `5 / 7` con pestañas (`src/components/WorkspaceTabs.tsx`):** el árbol ocupa 5 columnas a la izquierda y el panel derecho (7 columnas) se divide en las pestañas fijas **Analizador** y **Recorridos y Pila**, manteniendo siempre visibles debajo **Resultado**, **Modo Tutor** y **Almacenamiento e Historial**.
- **Nuevo `src/components/AnalysisBlock.tsx`:** muestra expresión con resaltado cruzado, estado de las 3 fases, fichas interactivas con micro-inspector hover/clic, vista alternable `Chips | Tabla`, escalera de precedencia interactiva y checklist de las 4 reglas sintácticas.
- **Adaptación de `TraversalsBlock.tsx`, `StackVisualizer.tsx` y `Header.tsx`:** ejecución animada de Preorden, Inorden y Posorden, indicadores explícitos `TOP` e `IsEmpty()`, identidad institucional completa con `Licencia Educativa No Comercial` y secciones plegables `Casos de prueba analizador` y `Casos prueba borde`.

## 14. Pruebas y evidencias

### 14.1. Evidencia de ejecución automatizada (Vitest 21/21 + TypeScript + Vite Build)

La suite de pruebas unitarias (`src/core/__tests__/core.test.ts`), la verificación estricta de tipos (`tsc --noEmit`) y el empaquetado de producción (`vite build`) se ejecutaron satisfactoriamente con **21 de 21 pruebas aprobadas (0 errores)** —cubriendo `CP01`–`CP14`, casos borde `B01`–`B08`, pila LIFO, recorridos, historial `.txt` y el desglose de diagnósticos léxico/sintácticos— y compilación limpia en Vite:

![Evidencia real de pruebas Vitest 18/18 y compilación Vite](img/evidencia_pruebas_vitest_build.jpg)

### 14.2. Matriz de resultados de los casos obligatorios CP01–CP14

| Caso | Expresión | Resultado esperado | Resultado obtenido | Fase / Validación | Estado |
| :---: | :--- | :--- | :--- | :--- | :---: |
| **CP01** | `25 + 13` | `38` | `38` | Léxico ✓ · Sintáctico ✓ · Eval ✓ | **APROBADO ✓** |
| **CP02** | `8 + 2 * 3` | `14` | `14` | Precedencia `*` > `+` | **APROBADO ✓** |
| **CP03** | `(8 + 2) * 3` | `30` | `30` | Agrupación `( )` | **APROBADO ✓** |
| **CP04** | `20 - 8 / 2` | `16` | `16` | Precedencia `/` > `-` | **APROBADO ✓** |
| **CP05** | `7 / 2` | `3.5` | `3.5` | Resultado decimal | **APROBADO ✓** |
| **CP06** | `2 ^ 3` | `8` | `8` | Operador `^` | **APROBADO ✓** |
| **CP07** | `10 % 3` | `1` | `1` | Operador `%` | **APROBADO ✓** |
| **CP08** | `2 ^ 3 ^ 2` | `512` | `512` | `^` derecha→izquierda (`2 3 2 ^ ^`) | **APROBADO ✓** |
| **CP09** | `(5 + 3) ^ 2 % 10` | `4` | `4` | Pre: `% ^ + 5 3 2 10` · Pos: `5 3 + 2 ^ 10 %` | **APROBADO ✓** |
| **CP10** | `5 @ 3` | Error léxico | `INVALID_CHARACTER` (`@`, col 3) | Léxico ✗ · Sintáctico detenido | **APROBADO ✓** |
| **CP11** | `8 + * 2` | Error sintáctico | `CONSECUTIVE_OPERATORS` (`+`, `*`) | Léxico ✓ · Sintáctico ✗ | **APROBADO ✓** |
| **CP12** | `(5 + 3` | Error sintáctico | `UNBALANCED_PARENTHESES` | Léxico ✓ (4 tokens) · Sintáctico ✗ | **APROBADO ✓** |
| **CP13** | `10 / 0` | Error de evaluación | `DIVISION_BY_ZERO` | Léxico ✓ · Sintáctico ✓ · Eval ✗ | **APROBADO ✓** |
| **CP14** | `10 % 0` | Error de evaluación | `MODULO_BY_ZERO` | Léxico ✓ · Sintáctico ✓ · Eval ✗ | **APROBADO ✓** |

### 14.3. Traza detallada de comprobación — Caso CP09: `(5 + 3) ^ 2 % 10`
- **Tokens:** `1:( PARÉNTESIS_APERTURA`, `2:5 NÚMERO`, `3:+ SUMA`, `4:3 NÚMERO`, `5:) PARÉNTESIS_CIERRE`, `6:^ POTENCIA`, `7:2 NÚMERO`, `8:% MÓDULO`, `9:10 NÚMERO`.
- **Recorridos:**
  - **Preorden:** `% ^ + 5 3 2 10`
  - **Inorden (con agrupación):** `(5 + 3) ^ 2 % 10`
  - **Posorden:** `5 3 + 2 ^ 10 %`
- **Evaluación con pila LIFO:**

| Paso | Nodo | Operación en pila | Pila resultante (tope a la derecha) | `TOP` | `IsEmpty()` |
| :---: | :---: | :--- | :--- | :---: | :---: |
| 1 | `5` | `PUSH(5)` | `[5]` | `5` | `false` |
| 2 | `3` | `PUSH(3)` | `[5, 3]` | `3` | `false` |
| 3 | `+` | `POP(3), POP(5) → 5 + 3 = 8 → PUSH(8)` | `[8]` | `8` | `false` |
| 4 | `2` | `PUSH(2)` | `[8, 2]` | `2` | `false` |
| 5 | `^` | `POP(2), POP(8) → 8 ^ 2 = 64 → PUSH(64)` | `[64]` | `64` | `false` |
| 6 | `10` | `PUSH(10)` | `[64, 10]` | `10` | `false` |
| 7 | `%` | `POP(10), POP(64) → 64 % 10 = 4 → PUSH(4)` | `[4]` | `4` | `false` |
| 8 | Fin | `TOP() = 4 → Resultado final` | `[4]` | `4` | `false` |

### 14.4. Casos límite adicionales verificados en Vitest

| Caso | Entrada | Resultado esperado | Código obtenido | Estado |
| :---: | :--- | :--- | :--- | :---: |
| B01 | `""` / `"   "` | Error sintáctico: expresión vacía | `EMPTY_INPUT` | **APROBADO ✓** |
| B02 | `()` | Error sintáctico: paréntesis vacíos | `EMPTY_PARENTHESES` | **APROBADO ✓** |
| B03 | `5 +` | Error sintáctico: falta operando derecho | `MISSING_OPERAND` | **APROBADO ✓** |
| B04 | `5 3` | Error sintáctico: operandos consecutivos | `CONSECUTIVE_OPERANDS` | **APROBADO ✓** |
| B05 | `5(3 + 2)` | Error sintáctico: multiplicación implícita | `CONSECUTIVE_OPERANDS` | **APROBADO ✓** |
| B06 | `)(` | Error sintáctico: paréntesis mal ubicados | `UNBALANCED_PARENTHESES` | **APROBADO ✓** |
| B07 | `10 ^ 400` | Error de evaluación: desbordamiento no finito | `NON_EVALUABLE_RESULT` | **APROBADO ✓** |
| B08 | `[5, +]` (posorden) | Error de evaluación: pila insuficiente | `STACK_UNDERFLOW` | **APROBADO ✓** |

## 15. Conclusiones individuales

La ampliación del proyecto del segundo parcial hacia el Proyecto Final permitió conectar de manera tangible la teoría de la Unidad 6 sobre las fases iniciales de un compilador con las estructuras de datos implementadas anteriormente. Separar explícitamente el análisis léxico (reconocimiento de tokens diferenciados), el análisis sintáctico básico (reglas estructurales y precedencia) y la evaluación con pila clarificó por qué un error léxico debe detener el proceso de inmediato, por qué un error sintáctico conserva visibles los tokens ya reconocidos y por qué una división o módulo entre cero corresponde a un error de evaluación en tiempo de ejecución y no a un error semántico.

Entre las principales dificultades técnicas resueltas destacaron: implementar la asociatividad de derecha a izquierda para la potencia (`2 ^ 3 ^ 2 = 512`) sin romper la asociatividad izquierda de `*`, `/`, `%`, `+` y `-`; preservar una agrupación mínima legible en el recorrido inorden; centralizar la definición de operadores en `src/core/operators.ts` para hacer seguras las modificaciones en tiempo real; y resolver la compatibilidad de entorno con Node.js 22 LTS para ejecutar satisfactoriamente las 21 pruebas automatizadas y la compilación en Vite. Asimismo, la bitácora continua en `CHANGELOG_IA.md` permitió aprovechar herramientas de IA con criterio crítico, verificando y adaptando cada cambio al alcance exacto de la asignatura.

## 16. Referencias

1. Louden, K. C. (2004). *Construcción de compiladores: Principios y práctica* (Cap. 1, «Introducción», y Cap. 3, «Gramáticas libres de contexto y análisis sintáctico»). Thomson / Cengage Learning.
2. Estrada Rentería, B. G. (2026). *Proyecto Final — Analizador léxico, sintáctico y evaluador gráfico de expresiones aritméticas (Clave FP34, Ciclo SEP26)*. Global University.
3. Estrada Rentería, B. G. (2026). *Unidad 6: Introducción a los Compiladores — Apuntes de clase para estudiantes*. Global University.
4. Global University (2026). *Programa de estudios de Estructuras de Datos y Compiladores (FP34)*, pp. 121–123.
5. Ibarra Morales, K. P. (2026). *Evaluación Parcial 02: Árboles binarios de expresión y evaluación aritmética mediante pilas* (repositorio base, Licencia Educativa No Comercial).
6. Documentación oficial de bibliotecas utilizadas: React (MIT), TypeScript (Apache-2.0), Vite (MIT), Tailwind CSS (MIT), Framer Motion (MIT), Lucide React (ISC) y Vitest (MIT).
