# Plan de Acción — Proyecto Final (FP34)

**Materia:** Estructuras de Datos y Compiladores (Clave FP34 · Séptimo cuatrimestre)  
**Institución:** Global University  
**Docente:** Dra. Blanca Guadalupe Estrada Rentería  
**Fuentes oficiales revisadas:** `ApuntesP3/Proyecto_Final_EDC_Global_University.pdf` y `ApuntesP3/Unidad_6_Introduccion_a_los_Compiladores_Apuntes_para_Estudiantes.pdf`  
**Base de partida:** Proyecto Integrador del Parcial 02 (Árbol Binario de Expresión y Evaluación con Pila en React + TypeScript)

---

## 1. Propósito y flujo funcional obligatorio

Ampliar el proyecto del segundo parcial para integrar explícitamente las fases iniciales de un analizador (Louden, cap. 1 / Unidad 6) sin construir un compilador completo:

```text
Expresión → Análisis léxico (tokens diferenciados) → Análisis sintáctico básico → Árbol binario y recorridos → Evaluación con pila LIFO → Resultado
```

### Alcance estricto (Secciones 1–6 del PDF oficial)
- **Operadores obligatorios:** `+`, `-`, `*`, `/`, `^` (potencia), `%` (módulo) y agrupación `( )`.
- **Números:** enteros y de punto flotante de varios dígitos, con resultados decimales.
- **Operadores unarios (duda resuelta en Pág. 2 del PDF oficial):** *"Se requieren operadores binarios; no es obligatorio implementar operadores unarios."* Se implementó modo binario estricto (`PARSER_RULES.allowUnarySign = false`), conmutable en 1 línea si se solicitara en vivo.
- **Precedencia y asociatividad:**
  1. `( )` — Agrupación
  2. `^` — Derecha a izquierda (`2 ^ 3 ^ 2 = 512`)
  3. `*`, `/`, `%` — Izquierda a derecha
  4. `+`, `-` — Izquierda a derecha
- **Tokens diferenciados (Pág. 3):** `NÚMERO`, `SUMA`, `RESTA`, `MULTIPLICACIÓN`, `DIVISIÓN`, `POTENCIA`, `MÓDULO`, `PARÉNTESIS_APERTURA`, `PARÉNTESIS_CIERRE`, mostrados en interfaz con `Posición · Lexema · Token`.
- **Fuera de alcance:** análisis semántico, tabla de símbolos, declaración de variables, autómatas finitos, gramáticas formales, generación de código y cualquier uso de `eval()` o equivalentes.

---

## 2. Requerimientos funcionales RF01–RF15 (Pág. 6)

| ID | Requerimiento funcional | Estado | Módulo principal |
|---|---|---|---|
| RF01 | Capturar expresiones desde la interfaz gráfica | Cumplido | `src/components/Header.tsx` |
| RF02 | Identificar y clasificar tokens diferenciados | Cumplido | `src/core/Lexer.ts`, `src/core/operators.ts` |
| RF03 | Mostrar gráficamente los tokens (`Posición · Lexema · Token`) | Cumplido | `src/components/AnalysisBlock.tsx` |
| RF04 | Detectar símbolos no reconocidos (ej. `@`) y detener flujo | Cumplido | `src/core/Lexer.ts`, `src/core/ExpressionTree.ts` |
| RF05 | Validar estructura sintáctica básica | Cumplido | `src/core/Parser.ts` |
| RF06 | Distinguir errores léxicos, sintácticos y de evaluación | Cumplido | `src/core/errors.ts`, `src/components/AnalysisBlock.tsx` |
| RF07 | Incorporar potencia (`^`) y módulo (`%`) | Cumplido | `src/core/operators.ts` |
| RF08 | Respetar precedencia, asociatividad y agrupación | Cumplido | `src/core/Parser.ts`, `src/core/operators.ts` |
| RF09 | Construir y visualizar árbol binario dinámico real | Cumplido | `src/core/Node.ts`, `src/components/TreeCanvas.tsx` |
| RF10 | Realizar y visualizar los 3 recorridos recursivos (con ejecución interactiva) | Cumplido | `src/core/traversals.ts`, `src/components/TraversalsBlock.tsx` |
| RF11 | Evaluar expresión mediante pila real (`PUSH`, `POP`, `TOP/PEEK`, `IsEmpty`) | Cumplido | `src/core/Stack.ts`, `src/core/evaluator.ts` |
| RF12 | Mostrar `PUSH`, `POP`, `TOP`, `IsEmpty` y pasos de evaluación | Cumplido | `src/components/StackVisualizer.tsx`, `src/components/TutorPanel.tsx` |
| RF13 | Mostrar resultados parciales y finales | Cumplido | `src/components/ResultBlock.tsx`, `src/components/TreeCanvas.tsx` |
| RF14 | Controlar errores de evaluación (`/ 0`, `% 0`, pila insuficiente, no evaluable) | Cumplido | `src/core/evaluator.ts`, `src/core/operators.ts` |
| RF15 | Reiniciar y procesar nuevas expresiones sin cerrar la app | Cumplido | `src/components/PlaybackControls.tsx`, `src/components/Header.tsx` |

---

## 3. Casos de prueba obligatorios CP01–CP14 (Pág. 7)

Cargados en `src/core/testCases.ts` (tanto en botones rápidos de la interfaz como en pruebas automatizadas `src/core/__tests__/core.test.ts`):

| Caso | Expresión | Resultado esperado |
|---|---|---|
| CP01 | `25 + 13` | `38` |
| CP02 | `8 + 2 * 3` | `14` |
| CP03 | `(8 + 2) * 3` | `30` |
| CP04 | `20 - 8 / 2` | `16` |
| CP05 | `7 / 2` | `3.5` |
| CP06 | `2 ^ 3` | `8` |
| CP07 | `10 % 3` | `1` |
| CP08 | `2 ^ 3 ^ 2` | `512` |
| CP09 | `(5 + 3) ^ 2 % 10` | `4` (Preorden: `% ^ + 5 3 2 10`, Inorden: `(5 + 3) ^ 2 % 10`, Posorden: `5 3 + 2 ^ 10 %`) |
| CP10 | `5 @ 3` | Error léxico (`INVALID_CHARACTER`) |
| CP11 | `8 + * 2` | Error sintáctico (`CONSECUTIVE_OPERATORS`) |
| CP12 | `(5 + 3` | Error sintáctico (`UNBALANCED_PARENTHESES`) |
| CP13 | `10 / 0` | Error de evaluación (`DIVISION_BY_ZERO`) |
| CP14 | `10 % 0` | Error de evaluación (`MODULO_BY_ZERO`) |

Casos borde adicionales (Secciones 5 y 8): entrada vacía `""`, paréntesis vacíos `()`, operandos consecutivos `5 3`, multiplicación implícita `5(3 + 2)` y operador sin operando derecho `5 +`.

---

## 4. Plan de cobertura de los 100 puntos de la rúbrica (Pág. 10)

### A. Aplicación funcional — 45 pts
- Análisis léxico e identificación gráfica de tokens (10 pts): `Lexer.ts` + `AnalysisBlock.tsx` (`Posición · Lexema · Token` con operadores diferenciados).
- Análisis sintáctico y gestión de errores (10 pts): `Parser.ts` + `errors.ts` (distinción Léxico / Sintáctico / Evaluación con columna marcada).
- Operadores, precedencia y resultados correctos (10 pts): `operators.ts` + `Parser.ts` + `core.test.ts` (CP01–CP14).
- Árboles, recorridos y evaluación mediante pila (10 pts): `Node.ts`, `traversals.ts`, `Stack.ts`, `evaluator.ts`.
- Interfaz gráfica, organización e interactividad (5 pts): ejecución interactiva de los 3 recorridos, paso a paso con pila, `TOP`, `IsEmpty`, historial descargable `.txt`.

### B. Documento técnico — 15 pts (16 apartados obligatorios, Pág. 8)
Lista de verificación para el reporte final:
1. Portada · 2. Índice · 3. Introducción · 4. Objetivo · 5. Descripción del proyecto · 6. Temas desarrollados (Unidad 6 + árboles/pilas) · 7. Estructuras de datos · 8. Análisis léxico · 9. Análisis sintáctico · 10. Reutilización de código · 11. Uso de IA · 12. Prompts utilizados (respaldados en `CHANGELOG_IA.md`) · 13. Adaptación del código (antes/después Parcial 2 → Final) · 14. Pruebas y evidencias (CP01–CP14 con capturas) · 15. Conclusiones individuales · 16. Referencias (Louden cap. 1, FP34, licencias).

### C. Defensa individual y modificación en tiempo real — 40 pts (Pág. 9)
Recetario rápido para las modificaciones listadas en la sección 11.1 del PDF oficial:

| Modificación solicitada en vivo | Archivo exacto | Cambio exacto (1 línea) |
|---|---|---|
| **Cambiar potencia de `^` a `**`** | `src/core/operators.ts` | En `OPERATOR_TABLE['^']`, cambiar `inputSymbol: '^'` → `inputSymbol: '**'` (`Lexer` soporta múltiples caracteres automáticamente). |
| **Deshabilitar temporalmente `%` (módulo)** | `src/core/operators.ts` | En `OPERATOR_TABLE['%']`, cambiar `enabled: true` → `enabled: false` (se rechazará como error léxico). |
| **Cambiar prioridad o asociatividad de un operador** | `src/core/operators.ts` | Ajustar `precedence` (`1`, `2`, `3`) o `associativity` (`'left'` / `'right'`). |
| **Cambiar el nombre de clasificación de un token** | `src/core/operators.ts` / `src/core/Token.ts` | Editar `tokenName` (p. ej. `'POTENCIA'` → `'EXPONENTE'`). |
| **Agregar o cambiar una regla de validación sintáctica** | `src/core/Parser.ts` | Editar `assertValidTokenSequence()` o `PARSER_RULES` en `src/core/operators.ts`. |
| **Ajustar recorridos o paréntesis en inorden** | `src/core/traversals.ts` | Editar `preorden`, `inorden`, `posorden` o `inordenConAgrupacion`. |
| **Modificar operación de pila o mensajes de error** | `src/core/Stack.ts`, `src/core/evaluator.ts`, `src/core/errors.ts` | Ajustar `evaluatePostorderNodes()` o `ERROR_LABELS`. |
