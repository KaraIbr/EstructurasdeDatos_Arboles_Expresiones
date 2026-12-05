import { isOperatorSymbol, OPERATORS, type Operator } from './operators';

export { isOperatorSymbol, OPERATORS, type Operator };

export type TokenType = 'NUMBER' | 'OPERATOR' | 'LPAREN' | 'RPAREN';

/** Etiquetas base por categoría general. */
export const TOKEN_TYPE_LABELS: Record<TokenType, string> = {
  NUMBER: 'NÚMERO',
  OPERATOR: 'OPERADOR',
  LPAREN: 'PARÉNTESIS_APERTURA',
  RPAREN: 'PARÉNTESIS_CIERRE',
};

/** Unidad léxica producida por el `Lexer`. */
export interface Token {
  /** Categoría estructural usada por el Parser. */
  readonly type: TokenType;
  /**
   * Nombre específico del token para mostrar en interfaz (distingue cada
   * operador entre sí y los paréntesis de apertura y cierre):
   * NÚMERO, SUMA, RESTA, MULTIPLICACIÓN, DIVISIÓN, POTENCIA, MÓDULO,
   * PARÉNTESIS_APERTURA, PARÉNTESIS_CIERRE.
   */
  readonly tokenName: string;
  /** Operador canónico si `type === 'OPERATOR'` (permite alias como '**' → '^'). */
  readonly operator?: Operator;
  /** Texto original del token en la expresión (ej. "12.5", "^", "%", "("). */
  readonly lexeme: string;
  /** Posición (base 0) del primer carácter en la cadena de entrada. */
  readonly position: number;
}
