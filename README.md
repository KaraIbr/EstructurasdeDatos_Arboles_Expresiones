<p align="center">
  <img src="docs/img/logo_global_university.png" alt="Global University — Innovación & Sostenibilidad" width="380" />
</p>

# Analizador Léxico, Sintáctico y Evaluador Gráfico de Expresiones Aritméticas

Aplicación web interactiva (**Proyecto Final · FP34**, ampliación del Parcial 02) que analiza léxica y sintácticamente expresiones aritméticas, construye dinámicamente un **Árbol Binario de Expresión**, ejecuta sus tres recorridos recursivos (**Preorden**, **Inorden con agrupación** y **Posorden**) y evalúa el resultado paso a paso mediante una **Pila LIFO real** sin utilizar `eval()` ni librerías matemáticas externas.

- **Institución:** Global University · Ingeniería en Seguridad Tecnológica y Desarrollo de Software
- **Asignatura:** Estructuras de Datos y Compiladores (Clave **FP34** · Ciclo SEP26)
- **Estudiante:** Karina Patricia Ibarra Morales
- **Docente:** Dra. Blanca Guadalupe Estrada Rentería

---

## Funcionalidades (Proyecto Final · FP34)

- **Análisis léxico básico (`src/core/Lexer.ts`):** reconoce enteros y decimales de varios dígitos, ignora espacios en blanco, clasifica paréntesis (`PARÉNTESIS_APERTURA`, `PARÉNTESIS_CIERRE`) y distingue cada operador (`SUMA`, `RESTA`, `MULTIPLICACIÓN`, `DIVISIÓN`, `POTENCIA`, `MÓDULO`). Detiene el procesamiento con error léxico ante símbolos no reconocidos (p. ej., `@`).
- **Análisis sintáctico básico (`src/core/Parser.ts`):** valida expresión vacía, paréntesis balanceados/ubicados/no vacíos (mediante `Stack<number>`), operandos por operador binario, prohibición de operadores consecutivos, operandos consecutivos y multiplicación implícita.
- **Precedencia y asociatividad obligatorias (`src/core/operators.ts`):**
  1. `( )` — Agrupación
  2. `^` — Potencia (**derecha a izquierda**, `2 ^ 3 ^ 2 = 512`)
  3. `*`, `/`, `%` — Multiplicación, división y módulo (**izquierda a derecha**)
  4. `+`, `-` — Suma y resta (**izquierda a derecha**)
- **Árbol binario dinámico y recorridos ejecutables:** nodos reales (`TreeNode` con `info`, `izq`, `der`), lienzo SVG con Pan/Zoom, badge de nodo activo y botones **Ejecutar** para animar Preorden, Inorden (con agrupación mínima) y Posorden sobre el árbol.
- **Evaluación con Pila LIFO real (`src/core/Stack.ts`, `src/core/evaluator.ts`):** operaciones `PUSH`, `POP`, `TOP/PEEK` e `IsEmpty()` visibles en pantalla; 1er `POP` = operando derecho y 2do `POP` = operando izquierdo; control de errores `/ 0`, `% 0`, pila insuficiente y desbordamiento numérico.
- **Catálogo integrado CP01–CP14 + casos borde:** accesibles con un clic desde la barra superior y verificados en pruebas unitarias.
- **Historial descargable `.txt`:** persistencia local de entradas, recorridos y resultados con exportación a texto plano.

---

## Capturas de pantalla

### Evidencia verificada de pruebas automatizadas y compilación (Vitest 18/18 + Vite Build)
![Pruebas Vitest 18/18 y compilación de producción](docs/img/evidencia_pruebas_vitest_build.jpg)

### Guía de capturas de la interfaz (Proyecto Final — pendientes de agregar en `img/`)

> Las capturas de código fuente **ya fueron generadas automáticamente** y embebidas en [docs/Documento_Tecnico_Proyecto_Final.md](docs/Documento_Tecnico_Proyecto_Final.md) (`docs/img/codigo_01_operadores.png` a `codigo_05_evaluador_pila.png`).  
> Solo resta agregar **4 capturas de la interfaz web** corriendo `npm run dev` en `http://localhost:5173/` y guardarlas en `img/` con estos nombres:

| Archivo a guardar en `img/` | Qué capturar en la interfaz |
| :--- | :--- |
| `img/p3_vista_general_cp09.png` | Carga **CP09** `(5 + 3) ^ 2 % 10`, pulsa **Evaluar** hasta terminar (`= 4`) mostrando árbol, tokens `Posición · Lexema · Token`, recorridos, pila con `TOP`/`IsEmpty` y resultado final. |
| `img/p3_potencia_cp08.png` | Carga **CP08** `2 ^ 3 ^ 2`, genera y evalúa (`= 512`) demostrando asociatividad derecha a izquierda (`2 3 2 ^ ^`). |
| `img/p3_errores_fases.png` | Carga **CP10** `5 @ 3` (error léxico que detiene sintaxis) o **CP12** `(5 + 3` (tokens conservados + error sintáctico) mostrando el panel de validaciones por fase. |
| `img/p3_error_evaluacion_cp14.png` | Carga **CP14** `10 % 0`, pulsa **Evaluar** hasta el paso de error controlado `Módulo entre cero` sin colapsar la app. |

*(Capturas base conservadas del Parcial 02 como referencia histórica: `img/main.png`, `img/modotutor.png`, `img/historial.png`.)*

---

## Requisitos y comandos

> **Requisito importante:** Node.js **20.19+ o 22 LTS** (Vite 8, TypeScript 7 y Vitest 5 requieren soporte ESM moderno).

```bash
# 1. Instalar dependencias
npm install

# 2. Iniciar servidor de desarrollo (http://localhost:5173)
npm run dev

# 3. Verificar tipos TypeScript
npm run typecheck

# 4. Ejecutar las 18 pruebas unitarias (CP01–CP14 y casos borde)
npm test

# 5. Generar build de producción
npm run build
```

---

## Estructura del proyecto

- `src/core/` — Núcleo lógico puro en TypeScript (cero dependencias de UI):
  - `operators.ts` — Fuente única de verdad (`OPERATOR_TABLE`, `inputSymbol`, `enabled`, `tokenName`, precedencia y asociatividad).
  - `Lexer.ts`, `Token.ts` — Análisis léxico básico y clasificación diferenciada de tokens.
  - `Parser.ts` — Validaciones sintácticas básicas y construcción del árbol por precedencia.
  - `Node.ts`, `ExpressionTree.ts`, `traversals.ts` — Árbol binario dinámico y recorridos recursivos.
  - `Stack.ts`, `evaluator.ts`, `errors.ts` — Pila LIFO enlazada, evaluación en posorden y errores tipados por fase.
  - `testCases.ts`, `__tests__/core.test.ts` — Catálogo oficial `CP01`–`CP14`, casos borde y suite Vitest.
- `src/hooks/` — Estado de análisis, reproducción de los 3 recorridos y evaluación paso a paso.
- `src/components/` — Interfaz gráfica nórdica (`AnalysisBlock`, `TreeCanvas`, `TraversalsBlock`, `StackVisualizer`, `ResultBlock`, `TutorPanel`, `HistoryBlock`).
- `docs/` — Documentación oficial del Proyecto Final:
  - [docs/Documento_Tecnico_Proyecto_Final.md](docs/Documento_Tecnico_Proyecto_Final.md) — Documento técnico completo (16 apartados, logo y capturas de código).
  - [docs/Plan_de_Accion_Proyecto_Final.md](docs/Plan_de_Accion_Proyecto_Final.md) — Plan de acción y recetario de modificación en tiempo real (40 pts).
- [CHANGELOG_IA.md](CHANGELOG_IA.md) — Registro trazable de intervenciones asistidas por IA.

---

## Licencia

Licencia Educativa No Comercial (Academic & Educational Non-Commercial License).  
Copyright © 2026 Karina Patricia Ibarra Morales · Global University.  
Este proyecto fue desarrollado exclusivamente con fines académicos y educativos para la asignatura de Estructuras de Datos y Compiladores. Ver [LICENSE](LICENSE) para más detalles.
