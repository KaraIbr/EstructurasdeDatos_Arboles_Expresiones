/**
 * Errores de dominio del núcleo lógico, clasificados por fase:
 *  - LEXICAL:    error detectado en el análisis léxico (detiene todo el flujo).
 *  - SYNTAX:     error detectado en el análisis sintáctico básico.
 *  - EVALUATION: error controlado durante la evaluación con pila.
 */
export type ValidationPhase = 'LEXICAL' | 'SYNTAX' | 'EVALUATION';

export type ExpressionErrorCode =
  | 'EMPTY_INPUT'
  | 'INVALID_CHARACTER'
  | 'INVALID_NUMBER'
  | 'UNBALANCED_PARENTHESES'
  | 'EMPTY_PARENTHESES'
  | 'CONSECUTIVE_OPERATORS'
  | 'MISSING_OPERAND'
  | 'CONSECUTIVE_OPERANDS'
  | 'UNEXPECTED_TOKEN'
  | 'DIVISION_BY_ZERO'
  | 'MODULO_BY_ZERO'
  | 'STACK_UNDERFLOW'
  | 'NON_EVALUABLE_RESULT'
  | 'MALFORMED_TREE';

/** Fase a la que pertenece cada código de error. */
export const ERROR_PHASE: Record<ExpressionErrorCode, ValidationPhase> = {
  INVALID_CHARACTER: 'LEXICAL',
  INVALID_NUMBER: 'LEXICAL',
  EMPTY_INPUT: 'SYNTAX',
  UNBALANCED_PARENTHESES: 'SYNTAX',
  EMPTY_PARENTHESES: 'SYNTAX',
  CONSECUTIVE_OPERATORS: 'SYNTAX',
  MISSING_OPERAND: 'SYNTAX',
  CONSECUTIVE_OPERANDS: 'SYNTAX',
  UNEXPECTED_TOKEN: 'SYNTAX',
  DIVISION_BY_ZERO: 'EVALUATION',
  MODULO_BY_ZERO: 'EVALUATION',
  STACK_UNDERFLOW: 'EVALUATION',
  NON_EVALUABLE_RESULT: 'EVALUATION',
  MALFORMED_TREE: 'EVALUATION',
};

export class ExpressionError extends Error {
  readonly code: ExpressionErrorCode;
  readonly phase: ValidationPhase;
  /** Posición (base 0) del carácter que originó el error, si aplica. */
  readonly position: number | null;

  constructor(code: ExpressionErrorCode, message: string, position: number | null = null) {
    super(message);
    this.name = 'ExpressionError';
    this.code = code;
    this.phase = ERROR_PHASE[code];
    this.position = position;
    Object.setPrototypeOf(this, ExpressionError.prototype);
  }
}

export function isExpressionError(value: unknown): value is ExpressionError {
  return value instanceof ExpressionError;
}

/** Normaliza cualquier valor lanzado a una `ExpressionError`. */
export function toExpressionError(value: unknown): ExpressionError {
  if (isExpressionError(value)) return value;
  const message = value instanceof Error ? value.message : String(value);
  return new ExpressionError('MALFORMED_TREE', `Error interno: ${message}`);
}

/** Etiquetas legibles para cada código de error. */
export const ERROR_LABELS: Record<ExpressionErrorCode, string> = {
  EMPTY_INPUT: 'Expresión vacía',
  INVALID_CHARACTER: 'Error léxico: símbolo no reconocido',
  INVALID_NUMBER: 'Error léxico: número mal formado',
  UNBALANCED_PARENTHESES: 'Paréntesis no balanceados',
  EMPTY_PARENTHESES: 'Paréntesis vacíos',
  CONSECUTIVE_OPERATORS: 'Operadores consecutivos',
  MISSING_OPERAND: 'Falta un operando',
  CONSECUTIVE_OPERANDS: 'Operandos consecutivos',
  UNEXPECTED_TOKEN: 'Símbolo inesperado',
  DIVISION_BY_ZERO: 'División entre cero',
  MODULO_BY_ZERO: 'Módulo entre cero',
  STACK_UNDERFLOW: 'Pila insuficiente',
  NON_EVALUABLE_RESULT: 'Resultado no evaluable',
  MALFORMED_TREE: 'Expresión no evaluable',
};
