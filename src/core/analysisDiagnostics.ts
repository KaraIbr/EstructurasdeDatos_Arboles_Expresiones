import { ERROR_LABELS, type ExpressionError } from './errors';
import type { EvaluationTrace } from './evaluator';
import { formatNumber } from './format';
import { getEnabledOperators, LEXER_RULES, OPERATOR_TABLE } from './operators';
import type { Token } from './Token';

/** Estado visual de una verificación individual del analizador sintáctico. */
export type CheckStatus = 'pass' | 'fail' | 'skipped';

/** Par de paréntesis emparejados durante el balanceo con pila. */
export interface ParenPair {
  readonly openIndex: number;
  readonly closeIndex: number;
  readonly openPos: number;
  readonly closePos: number;
  /** Profundidad de anidamiento (1 = paréntesis exterior, 2 = anidado dentro de otro, etc.). */
  readonly depth: number;
}

/**
 * Desglose explicativo de un token individual.
 *
 * Optimización de tokens: en lugar de inflar cada objeto `Token` con textos
 * largos durante el escaneo, esta descripción se calcula bajo demanda cuando la
 * interfaz inspecciona un token o despliega la tabla detallada.
 */
export interface TokenDescription {
  /** Posición ordinal del token (base 1, para lectura humana). */
  readonly order: number;
  /** Columna inicial y final en la cadena original (base 1). */
  readonly colStart: number;
  readonly colEnd: number;
  /** Categoría legible: Operando entero/decimal, Operador binario o Delimitador. */
  readonly category: string;
  /** Resumen breve de su papel técnico (valor, precedencia o nivel de agrupación). */
  readonly role: string;
  /** Explicación didáctica de por qué el analizador léxico lo clasificó así. */
  readonly reason: string;
  /** Si es '(' o ')', índice del paréntesis compañero en `tokens[]` (o `null`). */
  readonly pairTokenIndex: number | null;
}

/** Información del símbolo que detuvo la fase léxica (p. ej. '@' en `5 @ 3`). */
export interface LexicalErrorItem {
  readonly lexeme: string;
  readonly position: number;
  readonly code: ExpressionError['code'];
  readonly message: string;
  readonly reason: string;
}

/** Conteo rápido de unidades léxicas para mostrar un resumen sin saturar la vista. */
export interface TokenCounts {
  readonly total: number;
  readonly numbers: number;
  readonly operators: number;
  readonly parentheses: number;
}

/** Reporte estructurado de la Fase 1 (Análisis Léxico). */
export interface LexicalBreakdown {
  /**
   * Tokens reconocidos hasta completar la cadena o hasta el carácter inválido.
   * Nota: cuando hay error léxico, `AnalysisResult.tokens` se entrega vacío para
   * cumplir la detención inmediata (RF04), pero aquí conservamos los tokens
   * previos para mostrar exactamente dónde se detuvo el escáner.
   */
  readonly scannedTokens: readonly Token[];
  readonly counts: TokenCounts;
  readonly errorItem: LexicalErrorItem | null;
}

/** Resultado de una de las 4 verificaciones del analizador sintáctico. */
export interface SyntaxCheckItem {
  readonly id: 'not_empty' | 'parentheses_balance' | 'token_sequence' | 'precedence_tree';
  readonly title: string;
  readonly status: CheckStatus;
  /** Resumen de 1 línea visible siempre en el checklist. */
  readonly summary: string;
  /** Explicación detallada ("qué se detectó y por qué") visible al inspeccionar o ante error. */
  readonly detail: string;
  /** Índices (base 0) de los tokens relacionados, útiles para resaltado cruzado. */
  readonly relatedTokenIndices: readonly number[];
}

/** Reporte estructurado de la Fase 2 (Análisis Sintáctico Básico). */
export interface SyntaxBreakdown {
  readonly checks: readonly SyntaxCheckItem[];
  readonly parenPairs: readonly ParenPair[];
  readonly maxParenDepth: number;
  /** Símbolo de la raíz del árbol resultante (o `null` si no se construyó). */
  readonly rootSummary: string | null;
}

/** Cuenta cuántos números, operadores y paréntesis contiene una secuencia de tokens. */
export function summarizeTokenCounts(tokens: readonly Token[]): TokenCounts {
  let numbers = 0;
  let operators = 0;
  let parentheses = 0;
  for (const tok of tokens) {
    if (tok.type === 'NUMBER') numbers++;
    else if (tok.type === 'OPERATOR') operators++;
    else parentheses++;
  }
  return { total: tokens.length, numbers, operators, parentheses };
}

/**
 * Construye la explicación didáctica de un token a partir de las reglas reales
 * del núcleo (`OPERATOR_TABLE` y `LEXER_RULES`).
 *
 * Ventaja clave para la defensa en vivo: si modificas un operador, su prioridad,
 * su asociatividad o su nombre en `src/core/operators.ts`, esta explicación se
 * actualiza sola sin editar ningún componente de la interfaz.
 */
export function describeToken(
  token: Token,
  index: number,
  parenPairs: readonly ParenPair[] = [],
): TokenDescription {
  const colStart = token.position + 1;
  const colEnd = token.position + token.lexeme.length;

  // 1. Literal numérico (entero o decimal)
  if (token.type === 'NUMBER') {
    const isDecimal = token.lexeme.includes('.');
    const decimalRule = LEXER_RULES.requireLeadingDigitOnDecimal
      ? 'con dígito obligatorio antes del punto'
      : 'permitiendo punto decimal válido';
    return {
      order: index + 1,
      colStart,
      colEnd,
      category: isDecimal ? 'Operando decimal' : 'Operando entero',
      role: `Valor numérico = ${formatNumber(Number(token.lexeme))} · hoja del árbol`,
      reason: isDecimal
        ? `Secuencia de dígitos con un punto decimal (${decimalRule}); el escáner agrupa todos los caracteres contiguos en un solo token ${token.tokenName}.`
        : `Secuencia continua de dígitos (0–9) reconocida como literal entero; pasará a ser un nodo hoja en el árbol de expresión.`,
      pairTokenIndex: null,
    };
  }

  // 2. Operador aritmético binario (leído directo de OPERATOR_TABLE)
  if (token.type === 'OPERATOR') {
    const spec = token.operator ? OPERATOR_TABLE[token.operator] : undefined;
    const assocLabel = spec?.associativity === 'right' ? 'Derecha → Izquierda' : 'Izquierda → Derecha';
    const precedenceRank = spec ? spec.precedence : 0;
    return {
      order: index + 1,
      colStart,
      colEnd,
      category: 'Operador binario',
      role: spec
        ? `Precedencia interna ${precedenceRank} · ${assocLabel}`
        : `Operador ${token.tokenName}`,
      reason: spec
        ? `Coincide con "${spec.inputSymbol}" en OPERATOR_TABLE (${spec.name}): requiere operando izquierdo y derecho, precedencia ${precedenceRank} y asociatividad ${assocLabel.toLowerCase()}.`
        : `Símbolo clasificado como ${token.tokenName}.`,
      pairTokenIndex: null,
    };
  }

  // 3. Paréntesis de apertura o cierre
  const isOpen = token.type === 'LPAREN';
  const matchedPair = parenPairs.find((p) => (isOpen ? p.openIndex === index : p.closeIndex === index));
  const partnerIdx = matchedPair ? (isOpen ? matchedPair.closeIndex : matchedPair.openIndex) : null;
  const partnerCol = matchedPair ? (isOpen ? matchedPair.closePos + 1 : matchedPair.openPos + 1) : null;

  return {
    order: index + 1,
    colStart,
    colEnd,
    category: isOpen ? 'Delimitador de apertura' : 'Delimitador de cierre',
    role: matchedPair
      ? `Agrupación · profundidad ${matchedPair.depth} · pareja en col. ${partnerCol}`
      : 'Agrupación de prioridad máxima (sin pareja válida)',
    reason: isOpen
      ? `Inicia una subexpresión agrupada (máxima prioridad estructural). Los paréntesis guían al Parser pero no se convierten en nodos del árbol binario.`
      : `Cierra la subexpresión abierta en ${partnerCol !== null ? `la columna ${partnerCol}` : 'un nivel previo'}. Se verifica su balanceo mediante una pila LIFO.`,
    pairTokenIndex: partnerIdx,
  };
}

/** Genera la explicación técnica del motivo por el cual el Lexer rechazó un símbolo. */
export function buildLexicalErrorReason(error: ExpressionError): string {
  const allowedOps = getEnabledOperators()
    .map((op) => op.inputSymbol)
    .join(' ');
  if (error.code === 'INVALID_NUMBER') {
    return 'Un número solo puede contener dígitos (0–9) y a lo sumo un punto decimal bien ubicado. El análisis se detiene en la fase léxica.';
  }
  return `No pertenece al alfabeto permitido: dígitos (0–9), punto decimal, paréntesis ( ) u operadores habilitados (${allowedOps}). Al ser error léxico, las fases siguientes se detienen.`;
}

/**
 * Calcula el estado textual de la Fase 3 (Evaluación con Pila) a partir de la traza.
 * Se mantiene en `src/core/` para que los hooks de React no construyan mensajes de dominio.
 */
export function resolveEvaluationValidation(
  baseValidation: { readonly status: 'valid' | 'error' | 'skipped' | 'pending'; readonly detail: string },
  hasTree: boolean,
  trace: EvaluationTrace | null,
  stepIndex: number,
): { readonly status: 'valid' | 'error' | 'skipped' | 'pending'; readonly detail: string } {
  if (!hasTree || !trace) return baseValidation;

  const steps = trace.steps;
  const currentStep = stepIndex >= 0 ? steps[stepIndex] ?? null : null;
  const finished = steps.length > 0 && stepIndex === steps.length - 1;

  if (currentStep?.kind === 'ERROR' && currentStep.error) {
    return {
      status: 'error',
      detail: `${ERROR_LABELS[currentStep.error.code]}: ${currentStep.error.message}`,
    };
  }
  if (finished && currentStep?.kind === 'RESULT' && currentStep.result !== undefined) {
    return {
      status: 'valid',
      detail: `Evaluada correctamente con pila → resultado ${formatNumber(currentStep.result)}.`,
    };
  }
  if (stepIndex >= 0) {
    return {
      status: 'pending',
      detail: `En progreso: paso ${stepIndex + 1} de ${steps.length}.`,
    };
  }
  return baseValidation;
}
