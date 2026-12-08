import type { ExpressionErrorCode } from './errors';

export interface TestCaseSpec {
  readonly id: string;
  readonly expr: string;
  readonly hint: string;
  readonly category: 'valido' | 'error';
  readonly expectedResult?: number;
  readonly expectedError?: ExpressionErrorCode;
}

/**
 * Catálogo oficial de casos de prueba obligatorios CP01–CP14
 * (Sección 8 de Proyecto_Final_EDC_Global_University.pdf).
 */
export const PROJECT_TEST_CASES: readonly TestCaseSpec[] = [
  { id: 'CP01', expr: '25 + 13', hint: 'Suma con números de varios dígitos (= 38)', category: 'valido', expectedResult: 38 },
  { id: 'CP02', expr: '8 + 2 * 3', hint: 'Precedencia: * antes que + (= 14)', category: 'valido', expectedResult: 14 },
  { id: 'CP03', expr: '(8 + 2) * 3', hint: 'Agrupación con paréntesis (= 30)', category: 'valido', expectedResult: 30 },
  { id: 'CP04', expr: '20 - 8 / 2', hint: 'Precedencia: / antes que - (= 16)', category: 'valido', expectedResult: 16 },
  { id: 'CP05', expr: '7 / 2', hint: 'División con resultado decimal (= 3.5)', category: 'valido', expectedResult: 3.5 },
  { id: 'CP06', expr: '2 ^ 3', hint: 'Operador potencia (= 8)', category: 'valido', expectedResult: 8 },
  { id: 'CP07', expr: '10 % 3', hint: 'Operador módulo (= 1)', category: 'valido', expectedResult: 1 },
  { id: 'CP08', expr: '2 ^ 3 ^ 2', hint: 'Potencia derecha a izquierda: 2^(3^2) = 512', category: 'valido', expectedResult: 512 },
  { id: 'CP09', expr: '(5 + 3) ^ 2 % 10', hint: 'Expresión combinada con (), ^ y % (= 4)', category: 'valido', expectedResult: 4 },
  { id: 'CP10', expr: '5 @ 3', hint: 'Error léxico: símbolo @ no reconocido', category: 'error', expectedError: 'INVALID_CHARACTER' },
  { id: 'CP11', expr: '8 + * 2', hint: 'Error sintáctico: operadores consecutivos', category: 'error', expectedError: 'CONSECUTIVE_OPERATORS' },
  { id: 'CP12', expr: '(5 + 3', hint: 'Error sintáctico: paréntesis sin cerrar', category: 'error', expectedError: 'UNBALANCED_PARENTHESES' },
  { id: 'CP13', expr: '10 / 0', hint: 'Error de evaluación: división entre cero', category: 'error', expectedError: 'DIVISION_BY_ZERO' },
  { id: 'CP14', expr: '10 % 0', hint: 'Error de evaluación: módulo entre cero', category: 'error', expectedError: 'MODULO_BY_ZERO' },
];

/** Casos límite de validación sintáctica (Secciones 5 y 8 del documento oficial). */
export const EDGE_TEST_CASES: readonly TestCaseSpec[] = [
  { id: 'B01', expr: '', hint: 'Entrada vacía', category: 'error', expectedError: 'EMPTY_INPUT' },
  { id: 'B02', expr: '()', hint: 'Paréntesis vacíos', category: 'error', expectedError: 'EMPTY_PARENTHESES' },
  { id: 'B03', expr: '5 +', hint: 'Falta operando derecho', category: 'error', expectedError: 'MISSING_OPERAND' },
  { id: 'B04', expr: '5 3', hint: 'Operandos consecutivos', category: 'error', expectedError: 'CONSECUTIVE_OPERANDS' },
  { id: 'B05', expr: '5(3 + 2)', hint: 'Multiplicación implícita no permitida', category: 'error', expectedError: 'CONSECUTIVE_OPERANDS' },
];
