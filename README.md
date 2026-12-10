<p align="center">
  <img src="docs/img/logo_global_university.png" alt="Global University — Innovación & Sostenibilidad" width="380" />
</p>

# Analizador de Operaciones Aritméticas
### Árbol Binario de Expresión (AST), Recorridos Recursivos, Análisis Léxico/Sintáctico (BNF/EBNF) y Evaluación con Pila LIFO

Aplicación web educativa desarrollada en **React + TypeScript + Tailwind CSS** que integra todo el recorrido de la asignatura **Estructuras de Datos y Compiladores (FP34)**: desde la construcción de **Árboles Binarios de Expresión y Pilas LIFO** (Parcial 02) hasta el **Análisis Léxico, Análisis Sintáctico basado en reglas gramaticales EBNF, operadores avanzados (`^`, `%`) y diagnósticos interactivos por fase** (Parcial 03 / Proyecto Final), ejecutando cada cálculo de forma propia **sin utilizar `eval()` ni librerías matemáticas externas**.

- **Institución:** Global University — Facultad de Ingeniería (Innovación & Sostenibilidad)
- **Carrera:** Ingeniería en Seguridad Tecnológica y Desarrollo de Software (7.º cuatrimestre)
- **Asignatura:** Estructuras de Datos y Compiladores · Clave **FP34** · Ciclo SEP26
- **Estudiante:** Karina Patricia Ibarra Morales
- **Docente:** Dra. Blanca Guadalupe Estrada Rentería
- **Licenciamiento:** Licencia Educativa No Comercial ([LICENSE](LICENSE))

---

## Flujo completo del analizador

```text
Expresión aritmética
  → Fase 1: Análisis Léxico (Lexer → Tokens diferenciados + detección RF04)
  → Fase 2: Análisis Sintáctico (EBNF + 4 validaciones + Árbol Binario AST)
  → Fase 3: Recorridos Recursivos (Preorden, Inorden con agrupación, Posorden)
  → Fase 4: Evaluación con Pila LIFO real (PUSH, 1er POP derecho, 2do POP izquierdo, TOP, IsEmpty)
  → Resultado final / Error controlado + Almacenamiento e Historial (.txt)
```

---

## Evolución del proyecto (Parcial 02 → Parcial 03 / Proyecto Final)

| Área | Base del Parcial 02 | Ampliación del Parcial 03 (Proyecto Final FP34) |
| :--- | :--- | :--- |
| **Operadores** | Suma (`+`), resta (`-`), multiplicación (`*`), división (`/`) y paréntesis `( )`. | Diccionario centralizado `OPERATOR_TABLE` (`src/core/operators.ts`) con **potencia (`^`, derecha→izquierda)**, **módulo (`%`, izquierda→derecha)** y soporte para modificaciones en vivo en 1 línea. |
| **Análisis léxico** | Tokenización interna básica para el árbol. | Tokens diferenciados (`NÚMERO`, `SUMA`, `RESTA`, `MULTIPLICACIÓN`, `DIVISIÓN`, `POTENCIA`, `MÓDULO`, `PARÉNTESIS_APERTURA`, `PARÉNTESIS_CIERRE`), coincidencia más larga (`**`), detención inmediata `RF04` (`5 @ 3`) y explicación bajo demanda (`describeToken`). |
| **Análisis sintáctico** | Validación de paréntesis y construcción recursiva del árbol. | Reglas gramaticales no ambiguas **BNF/EBNF** $G=(T,N,P,S)$, checklist de **4 verificaciones** (no vacía, balanceo con `Stack`, secuencia contigua y precedencia/asociatividad) y conservación de tokens ante errores sintácticos. |
| **Árbol y recorridos** | Nodos dinámicos (`IZQ`, `INFO`, `DER`), `PanZoom` SVG, Preorden, Inorden y Posorden. | Enlace `O(1)` `tokenIndex` para resaltado cruzado Token ↔ Árbol, ejecución animada individual de los 3 recorridos e `inordenConAgrupacion()` (paréntesis mínimos). |
| **Evaluación y errores** | Pila LIFO enlazada (`Stack.ts`), Modo Tutor y división entre cero. | Control explícito de `TOP`, `IsEmpty()`, `% 0`, `STACK_UNDERFLOW`, desbordamiento (`NON_EVALUABLE_RESULT`) y clasificación estricta por fase (`LEXICAL`, `SYNTAX`, `EVALUATION`). |
| **Interfaz gráfica** | Dashboard nórdico en 2 columnas (`Árbol` + panel vertical), Modo Tutor e Historial `.txt`. | Layout `5 / 7` con **pestañas fijas** (`Analizador` \| `Recorridos y Pila`), micro-inspector hover/clic, vista `Chips \| Tabla`, escalera de precedencia interactiva, catálogo plegable `CP01–CP14` + `B01–B05` y bloques fijos (`Resultado`, `Modo Tutor`, `Historial`). |

---

## Marco teórico y reglas gramaticales (Louden, Caps. 1 y 3)

El analizador implementa el **Front-End de análisis** de un compilador conectado a un evaluador directo por pila. El lenguaje de expresiones se rige por una **gramática libre de contexto no ambigua** $G = (T, N, P, S)$:

- **Terminales ($T$):** `NÚMERO`, `+`, `-`, `*`, `/`, `^`, `%`, `(`, `)`
- **No terminales ($N$):** `exp`, `term`, `pot`, `factor`
- **Símbolo inicial ($S$):** `exp`

```ebnf
exp    ::= term   { ("+" | "-") term }
term   ::= pot    { ("*" | "/" | "%") pot }
pot    ::= factor [ "^" pot ]
factor ::= NÚMERO | "(" exp ")"
```

### Precedencia y asociatividad implementadas

| Prioridad | Símbolos | Asociatividad | Implementación en `Parser.ts` | Ejemplo verificado |
| :---: | :---: | :--- | :--- | :--- |
| **1** | `( )` | Agrupación (máxima prioridad) | `parsePrimary()` reinicia `parsePrecedence(1)` | `(8 + 2) * 3 = 30` |
| **2** | `^` | **Derecha → Izquierda** | `nextMinPrecedence = spec.precedence` | `2 ^ 3 ^ 2 = 512` |
| **3** | `*`, `/`, `%` | **Izquierda → Derecha** | `nextMinPrecedence = spec.precedence + 1` | `(5 + 3) ^ 2 % 10 = 4` |
| **4** | `+`, `-` | **Izquierda → Derecha** | `nextMinPrecedence = spec.precedence + 1` | `20 - 8 / 2 = 16` |

- **Parse Tree vs. AST:** el árbol generado es un **Árbol Sintáctico Abstracto (AST)** binario: operadores en nodos internos (grado 2), operandos en hojas (grado 0), sin nodos de paréntesis y con menor precedencia en la raíz.
- **Pila LIFO en Posorden:** al evaluar cada operador binario se realizan obligatoriamente dos extracciones: **1er `POP` = operando derecho**, **2do `POP` = operando izquierdo** → `PUSH(izquierdo [op] derecho)`.

---

## Funcionalidades principales

- **Análisis léxico (`src/core/Lexer.ts` y `src/core/analysisDiagnostics.ts`):** reconoce enteros y decimales de varios dígitos, ignora espacios en blanco, clasifica cada operador con su nombre de token específico, detiene todo el flujo ante caracteres inválidos (RF04) y genera explicaciones bajo demanda (`describeToken`) sin inflar los objetos `Token`.
- **Análisis sintáctico (`src/core/Parser.ts`):** ejecuta 4 validaciones explícitas (entrada no vacía, paréntesis balanceados con `Stack`, reglas de secuencia entre tokens contiguos bloqueando `()`, `8 + * 2`, `5 3`, `5(3+2)`, y construcción del AST por precedencia).
- **Árbol binario interactivo (`src/core/Node.ts`, `src/components/TreeCanvas.tsx`):** nodos dinámicos, altura, conteo, valores parciales en vivo, acercamiento/arrastre (`PanZoom`) y aro punteado sincronizado al inspeccionar tokens.
- **Recorridos recursivos ejecutables (`src/core/traversals.ts`, `src/components/TraversalsBlock.tsx`):** Preorden, Inorden (con agrupación mínima) y Posorden con botón **Ejecutar** para animar el recorrido sobre el árbol y comparación de valores entre notaciones (`notations.ts`).
- **Pila LIFO real y Modo Tutor (`src/core/Stack.ts`, `src/core/evaluator.ts`, `src/components/TutorPanel.tsx`):** lista simplemente enlazada en $O(1)$ con indicadores `PUSH`, `POP`, `TOP/PEEK`, `IsEmpty()`, narración didáctica paso a paso y controles de velocidad.
- **Almacenamiento e historial descargable (`src/core/storage.ts`, `src/lib/browserStorage.ts`):** persistencia en `localStorage` de entradas, recorridos y resultados con exportación directa a `.txt`.

---

## Casos de prueba verificados (`CP01`–`CP14` + casos borde)

La suite automatizada en [src/core/__tests__/core.test.ts](src/core/__tests__/core.test.ts) valida **21 / 21 pruebas aprobadas** en Vitest:

| Caso | Expresión | Resultado esperado | Fase verificada |
| :---: | :--- | :--- | :--- |
| **CP01** | `25 + 13` | `38` | Suma multi-dígito |
| **CP02** | `8 + 2 * 3` | `14` | Precedencia `*` > `+` |
| **CP03** | `(8 + 2) * 3` | `30` | Agrupación `( )` |
| **CP04** | `20 - 8 / 2` | `16` | Precedencia `/` > `-` |
| **CP05** | `7 / 2` | `3.5` | Resultado decimal |
| **CP06** | `2 ^ 3` | `8` | Potencia `^` |
| **CP07** | `10 % 3` | `1` | Módulo `%` |
| **CP08** | `2 ^ 3 ^ 2` | `512` | Asociatividad derecha `2^(3^2)` |
| **CP09** | `(5 + 3) ^ 2 % 10` | `4` | Integración `()`, `^`, `%` · Posorden `5 3 + 2 ^ 10 %` |
| **CP10** | `5 @ 3` | Error léxico (`INVALID_CHARACTER`) | Detención inmediata en Fase 1 |
| **CP11** | `8 + * 2` | Error sintáctico (`CONSECUTIVE_OPERATORS`) | Regla de secuencia en Fase 2 |
| **CP12** | `(5 + 3` | Error sintáctico (`UNBALANCED_PARENTHESES`) | Balanceo con `Stack` en Fase 2 |
| **CP13** | `10 / 0` | Error de evaluación (`DIVISION_BY_ZERO`) | Control aritmético en Fase 3 |
| **CP14** | `10 % 0` | Error de evaluación (`MODULO_BY_ZERO`) | Control aritmético en Fase 3 |
| **B01–B08** | `""`, `()`, `5 +`, `5 3`, `5(3+2)`, `)(`, `10 ^ 400`, `[5, +]` | Errores controlados por fase | Casos borde + `STACK_UNDERFLOW` + overflow |

---

## Capturas de interfaz, código y evidencias

### Interfaz base (Árbol binario, Modo Tutor e Historial `.txt`)

| Vista principal y árbol | Modo Tutor paso a paso | Historial persistente `.txt` |
| :---: | :---: | :---: |
| ![Vista general](img/main.png) | ![Modo Tutor](img/modotutor.png) | ![Historial](img/historial.png) |

### Evidencia de pruebas automatizadas y compilación

![Evidencia de pruebas Vitest y compilación Vite](docs/img/evidencia_pruebas_vitest_build.jpg)

### Capturas estilizadas del código fuente (`docs/img/`)
- [codigo_01_operadores.png](docs/img/codigo_01_operadores.png) — Tabla central `OPERATOR_TABLE` (`src/core/operators.ts`)
- [codigo_02_lexer.png](docs/img/codigo_02_lexer.png) — Análisis léxico con traza `tokenizeWithTrace()` (`src/core/Lexer.ts`)
- [codigo_07_diagnostico_tokens.png](docs/img/codigo_07_diagnostico_tokens.png) — Diagnóstico bajo demanda `describeToken()` (`src/core/analysisDiagnostics.ts`)
- [codigo_06_parser_validaciones.png](docs/img/codigo_06_parser_validaciones.png) — Balanceo con `Stack` y secuencia (`src/core/Parser.ts`)
- [codigo_03_parser.png](docs/img/codigo_03_parser.png) — Reglas EBNF `parsePrecedence()` y `parsePrimary()` (`src/core/Parser.ts`)
- [codigo_04_recorridos.png](docs/img/codigo_04_recorridos.png) — Recorridos recursivos e `inordenConAgrupacion()` (`src/core/traversals.ts`)
- [codigo_05_evaluador_pila.png](docs/img/codigo_05_evaluador_pila.png) — Evaluación en Posorden con Pila LIFO (`src/core/evaluator.ts`)

---

## Arquitectura modular (Separación Front / Back)

```text
src/
├── core/                         # Back lógico puro en TypeScript (0% React / DOM)
│   ├── operators.ts              # Fuente única de verdad (OPERATOR_TABLE, LEXER_RULES, PARSER_RULES)
│   ├── Token.ts                  # Definición liviana de Token y etiquetas base
│   ├── Lexer.ts                  # Fase 1: escaneo carácter por carácter y error léxico (RF04)
│   ├── Parser.ts                 # Fase 2: 4 validaciones sintácticas y AST por precedencia EBNF
│   ├── analysisDiagnostics.ts    # Explicaciones bajo demanda (describeToken) y reporte de fases
│   ├── Node.ts / contracts.ts    # Clase TreeNode (IZQ/INFO/DER + tokenIndex) e interfaces INode/IStack
│   ├── ExpressionTree.ts         # Fachada del flujo completo Lexer → Parser → Árbol
│   ├── traversals.ts             # Preorden, Inorden, Posorden, inordenConAgrupacion y altura
│   ├── Stack.ts                  # Pila LIFO real con lista simplemente enlazada en O(1)
│   ├── evaluator.ts / notations.ts # Evaluación paso a paso en Posorden y comparación de notaciones
│   ├── errors.ts / format.ts / storage.ts / testCases.ts
│   └── __tests__/core.test.ts    # 21 pruebas unitarias automatizadas (Vitest)
├── hooks/
│   └── useExpressionEvaluator.ts # Puente React (useReducer, pestañas, reproducción y mapa token→nodo)
├── lib/
│   ├── treeLayout.ts             # Cálculo de coordenadas SVG del árbol
│   └── browserStorage.ts         # Adaptador aislado de localStorage y descarga .txt
└── components/                   # Front visual nórdico (100% presentacional)
    ├── Header.tsx / WorkspaceTabs.tsx / AnalysisBlock.tsx
    ├── TreeCanvas.tsx / PanZoom.tsx / TraversalsBlock.tsx / StackVisualizer.tsx
    └── ResultBlock.tsx / TutorPanel.tsx / PlaybackControls.tsx / HistoryBlock.tsx
```

### Guía rápida para modificaciones en tiempo real

| Ajuste solicitado | Archivo | Cambio directo |
| :--- | :--- | :--- |
| Cambiar potencia de `^` a `**` | `src/core/operators.ts` | `inputSymbol: '**'` en `OPERATOR_TABLE['^']` |
| Deshabilitar módulo `%` | `src/core/operators.ts` | `enabled: false` en `OPERATOR_TABLE['%']` |
| Cambiar precedencia o asociatividad | `src/core/operators.ts` | Ajustar `precedence` (`1`/`2`/`3`) o `associativity` (`'left'`/`'right'`) |
| Renombrar un token léxico | `src/core/operators.ts` | Editar `tokenName` (p. ej. `'POTENCIA'` → `'EXPONENTE'`) |
| Habilitar signo unario negativo | `src/core/operators.ts` | `PARSER_RULES.allowUnarySign = true` |
| Modificar una regla sintáctica | `src/core/Parser.ts` | Editar `assertValidTokenSequence()` |

---

## Documentación y entregables incluidos

- **[docs/DocumentoFinal.pdf](docs/DocumentoFinal.pdf)** — Documento técnico completo formateado en PDF (18 páginas, portada formal con logo, índice paginado, reglas gramaticales BNF/EBNF y 7 capturas de código).
- **[docs/Documento_Tecnico_Proyecto_Final.md](docs/Documento_Tecnico_Proyecto_Final.md)** — Fuente Markdown del Documento Técnico (16 apartados).
- **[docs/presentacion/Presentacion_Parcial3_FP34.html](docs/presentacion/Presentacion_Parcial3_FP34.html)** — Presentación ejecutiva interactiva de 14 diapositivas (abrir directo en navegador, flechas `←`/`→`, `F` pantalla completa).
- **[docs/Guia_Estudio_Analizador.md](docs/Guia_Estudio_Analizador.md)** — Guía rápida de arquitectura y defensa oral.
- **[docs/Plan_de_Accion_Proyecto_Final.md](docs/Plan_de_Accion_Proyecto_Final.md)** — Plan de acción, matriz RF01–RF15 y rúbrica de 100 pts.
- **[CHANGELOG_IA.md](CHANGELOG_IA.md)** — Bitácora trazable de intervenciones asistidas por IA (Claude y Gemini).

---

## Requisitos y comandos

> **Requisito:** Node.js **20.19+ o 22 LTS**.

```bash
# 1. Instalar dependencias
npm install

# 2. Iniciar servidor de desarrollo (http://localhost:5173)
npm run dev

# 3. Verificar tipos TypeScript
npm run typecheck

# 4. Ejecutar las 21 pruebas unitarias (CP01–CP14, casos borde y diagnósticos)
npm test

# 5. Generar build de producción
npm run build
```

---

## Licencia

**Licencia Educativa No Comercial** (*Academic & Educational Non-Commercial License*).  
Copyright © 2026 Karina Patricia Ibarra Morales — Global University (Facultad de Ingeniería).  
Desarrollado exclusivamente con fines académicos y educativos para la asignatura de Estructuras de Datos y Compiladores. Queda prohibida su distribución, venta o explotación con fines comerciales. Ver [LICENSE](LICENSE).
