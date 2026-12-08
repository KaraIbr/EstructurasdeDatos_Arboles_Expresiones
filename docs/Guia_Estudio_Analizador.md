# Guía de Estudio y Defensa — Analizador de Operaciones Aritméticas (FP34)

**Estudiante:** Karina Patricia Ibarra Morales  
**Docente:** Dra. Blanca Guadalupe Estrada Rentería  
**Institución:** Global University · Facultad de Ingeniería  
**Licencia:** Licencia Educativa No Comercial ([LICENSE](../LICENSE))

---

## 1. Arquitectura en 3 capas (Separación Front / Back)

Para responder claramente *"¿cómo está separado el código?"*:

| Capa | Carpeta | Responsabilidad | ¿Usa React o DOM? |
|---|---|---|---|
| **Back lógico (Núcleo)** | `src/core/` | Operadores, Lexer, Parser, diagnósticos, Árbol binario, recorridos recursivos, Pila LIFO, Evaluador e historial plano. | **No** (100% TypeScript puro, probado con Vitest). |
| **Puente / Adaptadores** | `src/hooks/` y `src/lib/` | Conecta el núcleo con React (`useExpressionEvaluator.ts`), calcula coordenadas del árbol (`treeLayout.ts`) y maneja `localStorage`/descarga `.txt` (`browserStorage.ts`). | Sí (solo estado y navegador). |
| **Front visual (UI)** | `src/components/` y `src/App.tsx` | Muestra el árbol, las pestañas (`Analizador` y `Recorridos y Pila`), `Resultado`, `Modo Tutor` e `Historial`. No calcula matemáticas. | Sí (React + Tailwind). |

---

## 2. Cómo explicar la nueva interfaz (en 30 segundos)

1. **Encabezado:** identifica el proyecto (*Analizador de Operaciones Aritméticas*), datos institucionales, licencia no comercial, campo de expresión y los botones rápidos divididos en **Casos de prueba analizador** (`CP01`–`CP14`) y **Casos prueba borde** (`B01`–`B05`).
2. **Izquierda (5 columnas):** el **Árbol Binario de Expresión** con zoom/arrastre. Al pasar el mouse por un token en la pestaña `Analizador`, su nodo correspondiente se marca con un aro punteado.
3. **Derecha (7 columnas) dividida en 2 zonas:**
   - **Zona superior con 2 pestañas (`WorkspaceTabs.tsx`):**
     - **`Analizador`:** Fase 1 (Léxico) y Fase 2 (Sintáctico) con fichas interactivas, micro-inspector al pasar el cursor (clic para fijar), conmutador `Chips | Tabla` y checklist de las 4 reglas del `Parser`.
     - **`Recorridos y Pila`:** Fase 3 con Preorden, Inorden, Posorden interactivos y la Pila LIFO (`PUSH`, `POP`, `TOP`, `IsEmpty()`).
     - *Cambio automático simple:* si hay error léxico o sintáctico, enfoca sola la pestaña `Analizador`; al pulsar **Evaluar** o ejecutar un recorrido, pasa a `Recorridos y Pila`. Siempre puedes cambiar manualmente con clic.
   - **Zona inferior fija (siempre visible):** **Resultado**, **Modo Tutor** (con controles paso a paso) y **Almacenamiento e Historial** (con exportación `.txt`).

---

## 3. Cómo funciona cada fase del Analizador (para explicar leyendo el código)

### Fase 1 — Análisis Léxico (`src/core/Lexer.ts`)
- Recorre la cadena carácter por carácter (`while (this.position < this.source.length)`):
  1. Ignora espacios en blanco (`isWhitespace`).
  2. Si ve dígito o `.`, llama a `readNumber()` y valida que el formato sea un entero o decimal válido → token **`NÚMERO`**.
  3. Si coincide con algún operador habilitado de `OPERATOR_TABLE` (`matchOperator`, buscando primero símbolos largos como `**`), crea un token diferenciado (`SUMA`, `RESTA`, `MULTIPLICACIÓN`, `DIVISIÓN`, `POTENCIA`, `MÓDULO`).
  4. Si ve `(` o `)`, crea `PARÉNTESIS_APERTURA` o `PARÉNTESIS_CIERRE`.
  5. Si ve cualquier otro símbolo (como `@` en `5 @ 3`), **detiene el escaneo de inmediato** (RF04) y devuelve error léxico (`INVALID_CHARACTER`) indicando columna y razón.
- **Optimización de tokens (`src/core/analysisDiagnostics.ts`):** cada objeto `Token` guarda solo lo mínimo (`type`, `tokenName`, `operator`, `lexeme`, `position`). La función `describeToken()` calcula la explicación pedagógica ("qué se detectó y por qué") bajo demanda leyendo directo de `OPERATOR_TABLE`.

### Fase 2 — Análisis Sintáctico Básico (`src/core/Parser.ts`)
El método `parseWithReport()` ejecuta **4 pasos ordenados** (los mismos 4 puntos que se ven en el checklist de la pestaña `Analizador`):
1. **`assertNotEmpty()`:** rechaza cadena vacía (`EMPTY_INPUT`).
2. **`assertBalancedParentheses()`:** usa nuestra propia clase `Stack` (`PUSH` por cada `(`, `POP` por cada `)`). Registra cada par `(col A ↔ col B)` y profundidad máxima; si falta cierre o sobra `)`, lanza `UNBALANCED_PARENTHESES`.
3. **`assertValidTokenSequence()`:** revisa inicio, fin y cada par de tokens contiguos para bloquear `()`, operadores consecutivos (`8 + * 2`), falta de operando (`5 +`), operandos consecutivos (`5 3`) y multiplicación implícita (`5(3 + 2)`).
4. **`parsePrecedence(minPrecedence)`:** construye el Árbol Binario respetando prioridad y asociatividad desde `OPERATOR_TABLE`:
   - Izquierda a derecha (`+ - * / %`): el hijo derecho exige `precedence + 1`.
   - Derecha a izquierda (`^`): el hijo derecho exige `precedence`, por eso `2 ^ 3 ^ 2` agrupa como `2 ^ (3 ^ 2) = 512`.
   - Cada `TreeNode` guarda su `tokenIndex` original (base 0) para enlazarse con la interfaz en tiempo `O(1)`.

### Fase 3 — Recorridos y Evaluación con Pila (`src/core/traversals.ts`, `Stack.ts`, `evaluator.ts`)
- **Recorridos recursivos:** Preorden (`Raíz → Izq → Der`), Inorden (`Izq → Raíz → Der`, con agrupación explícita) y Posorden (`Izq → Der → Raíz`).
- **Regla crítica de la Pila LIFO en Posorden:**
  - Operando → `PUSH(valor)`.
  - Operador → **1er `POP()` = operando derecho**, **2do `POP()` = operando izquierdo**, aplica `izquierdo [op] derecho`, y hace `PUSH(resultado)`.
  - Al terminar, verifica `!IsEmpty()` y `size === 1`, entregando `TOP()` como resultado final.
  - Controla división entre cero (`DIVISION_BY_ZERO`), módulo entre cero (`MODULO_BY_ZERO`), pila insuficiente (`STACK_UNDERFLOW`) y desbordamiento (`NON_EVALUABLE_RESULT`).

---

## 4. Recetario rápido para modificaciones en vivo (Defensa — 40 pts)

Todo cambio de operadores se realiza en **`src/core/operators.ts`** y se refleja automáticamente en el Lexer, el Parser, el Árbol, la Evaluación y las explicaciones de la pestaña `Analizador`:

| Si la maestra pide en vivo… | Archivo | Cambio exacto |
|---|---|---|
| Cambiar potencia `^` por `**` | `src/core/operators.ts` | En `OPERATOR_TABLE['^']`: `inputSymbol: '^'` → `inputSymbol: '**'` |
| Deshabilitar el módulo `%` | `src/core/operators.ts` | En `OPERATOR_TABLE['%']`: `enabled: true` → `enabled: false` |
| Cambiar precedencia o asociatividad | `src/core/operators.ts` | Cambiar `precedence` (`1`/`2`/`3`) o `associativity` (`'left'`/`'right'`) |
| Renombrar un token (ej. `POTENCIA` → `EXPONENTE`) | `src/core/operators.ts` | Cambiar `tokenName` en el operador correspondiente |
| Permitir signo unario negativo (ej. `-5 + 3`) | `src/core/operators.ts` | En `PARSER_RULES`: `allowUnarySign: true` |
| Modificar una regla de secuencia sintáctica | `src/core/Parser.ts` | Método `assertValidTokenSequence()` |
