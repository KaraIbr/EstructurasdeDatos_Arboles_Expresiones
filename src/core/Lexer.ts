import { ExpressionError } from './errors';
import { getEnabledOperators, LEXER_RULES, type OperatorSpec } from './operators';
import { TOKEN_TYPE_LABELS, type Token } from './Token';

const NUMBER_WITH_LEADING_DIGIT = /^\d+(\.\d+)?$/;
const NUMBER_ALLOWING_LEADING_DOT = /^(\d+(\.\d+)?|\.\d+)$/;

function isDigit(ch: string): boolean {
  return ch >= '0' && ch <= '9';
}

function isWhitespace(ch: string): boolean {
  return ch === ' ' || ch === '\t' || ch === '\n' || ch === '\r';
}

/**
 * Analizador léxico básico (tokenizer).
 *
 * Recorre la cadena carácter por carácter ignorando espacios en blanco y
 * clasifica cada unidad en un `Token` con nombre específico:
 *  - NÚMERO (enteros y decimales de varios dígitos)
 *  - PARÉNTESIS_APERTURA '(' y PARÉNTESIS_CIERRE ')'
 *  - Operadores habilitados en `OPERATOR_TABLE` (SUMA, RESTA, MULTIPLICACIÓN,
 *    DIVISIÓN, POTENCIA, MÓDULO), soportando símbolos de 1 o más caracteres.
 *
 * Ante cualquier símbolo no reconocido (por ejemplo '@'), detiene de inmediato
 * el procesamiento lanzando un `ExpressionError` de fase léxica.
 */
export class Lexer {
  private readonly source: string;
  private position = 0;

  constructor(source: string) {
    this.source = source;
  }

  tokenize(): Token[] {
    const tokens: Token[] = [];
    const enabledOps = getEnabledOperators();
    this.position = 0;

    while (this.position < this.source.length) {
      const ch = this.source.charAt(this.position);

      if (isWhitespace(ch)) {
        this.position++;
        continue;
      }

      if (isDigit(ch) || ch === '.') {
        tokens.push(this.readNumber());
        continue;
      }

      const matchedOp = this.matchOperator(enabledOps);
      if (matchedOp) {
        const start = this.position;
        this.position += matchedOp.inputSymbol.length;
        tokens.push({
          type: 'OPERATOR',
          tokenName: matchedOp.tokenName,
          operator: matchedOp.symbol,
          lexeme: matchedOp.inputSymbol,
          position: start,
        });
        continue;
      }

      if (ch === '(') {
        tokens.push({
          type: 'LPAREN',
          tokenName: TOKEN_TYPE_LABELS.LPAREN,
          lexeme: ch,
          position: this.position++,
        });
        continue;
      }

      if (ch === ')') {
        tokens.push({
          type: 'RPAREN',
          tokenName: TOKEN_TYPE_LABELS.RPAREN,
          lexeme: ch,
          position: this.position++,
        });
        continue;
      }

      const allowed = enabledOps.map((o) => o.inputSymbol).join(' ');
      throw new ExpressionError(
        'INVALID_CHARACTER',
        `El símbolo '${ch}' (columna ${this.position + 1}) no está reconocido: solo se admiten números, paréntesis y operadores ${allowed}.`,
        this.position,
      );
    }

    return tokens;
  }

  /** Busca la coincidencia más larga contra los operadores habilitados. */
  private matchOperator(enabledOps: readonly OperatorSpec[]): OperatorSpec | null {
    for (const spec of enabledOps) {
      if (this.source.startsWith(spec.inputSymbol, this.position)) {
        return spec;
      }
    }
    return null;
  }

  /** Consume un literal numérico completo: dígitos y, opcionalmente, un punto decimal. */
  private readNumber(): Token {
    const start = this.position;
    while (this.position < this.source.length) {
      const ch = this.source.charAt(this.position);
      if (!isDigit(ch) && ch !== '.') break;
      this.position++;
    }
    const lexeme = this.source.slice(start, this.position);
    const pattern = LEXER_RULES.requireLeadingDigitOnDecimal
      ? NUMBER_WITH_LEADING_DIGIT
      : NUMBER_ALLOWING_LEADING_DOT;

    if (!pattern.test(lexeme)) {
      throw new ExpressionError(
        'INVALID_NUMBER',
        `El número '${lexeme}' en la columna ${start + 1} está mal formado.`,
        start,
      );
    }
    return {
      type: 'NUMBER',
      tokenName: TOKEN_TYPE_LABELS.NUMBER,
      lexeme,
      position: start,
    };
  }
}
