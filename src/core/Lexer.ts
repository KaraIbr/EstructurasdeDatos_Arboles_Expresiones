import { buildLexicalErrorReason, type LexicalErrorItem } from './analysisDiagnostics';
import { ExpressionError, toExpressionError } from './errors';
import { getEnabledOperators, LEXER_RULES, type OperatorSpec } from './operators';
import { TOKEN_TYPE_LABELS, type Token } from './Token';

/** Expresiones regulares simples para validar literales numéricos (enteros y decimales). */
const NUMBER_WITH_LEADING_DIGIT = /^\d+(\.\d+)?$/;
const NUMBER_ALLOWING_LEADING_DOT = /^(\d+(\.\d+)?|\.\d+)$/;

function isDigit(ch: string): boolean {
  return ch >= '0' && ch <= '9';
}

function isWhitespace(ch: string): boolean {
  return ch === ' ' || ch === '\t' || ch === '\n' || ch === '\r';
}

/** Resultado completo del escaneo léxico, útil tanto para ejecución normal como para diagnóstico. */
export interface LexerTrace {
  readonly tokens: readonly Token[];
  readonly error: ExpressionError | null;
  readonly errorItem: LexicalErrorItem | null;
}

/**
 * Fase 1 — Analizador léxico básico (Lexer / Tokenizer).
 *
 * Recorre la cadena carácter por carácter ignorando espacios en blanco y
 * agrupa cada unidad válida en un `Token` diferenciado:
 *  - `NÚMERO` (enteros y decimales de varios dígitos)
 *  - `PARÉNTESIS_APERTURA` '(' y `PARÉNTESIS_CIERRE` ')'
 *  - Operadores habilitados en `OPERATOR_TABLE` (`SUMA`, `RESTA`, `MULTIPLICACIÓN`,
 *    `DIVISIÓN`, `POTENCIA`, `MÓDULO`), soportando símbolos de 1 o más caracteres.
 *
 * Regla RF04: ante cualquier símbolo no reconocido (p. ej. '@') o número mal
 * formado, detiene de inmediato el procesamiento reportando error léxico.
 */
export class Lexer {
  private readonly source: string;
  private position = 0;

  constructor(source: string) {
    this.source = source;
  }

  /**
   * Versión estándar: devuelve todos los tokens o lanza `ExpressionError` si hay error léxico.
   * Reutiliza `tokenizeWithTrace()` para no duplicar la lógica de escaneo.
   */
  tokenize(): Token[] {
    const trace = this.tokenizeWithTrace();
    if (trace.error) throw trace.error;
    return [...trace.tokens];
  }

  /**
   * Versión con traza para la interfaz y pruebas:
   * si ocurre un error léxico, conserva los tokens reconocidos antes del fallo
   * junto con el símbolo exacto que detuvo el proceso.
   */
  tokenizeWithTrace(): LexerTrace {
    const tokens: Token[] = [];
    // Se calcula una sola vez por corrida (ordenado por longitud descendente para soportar '**').
    const enabledOps = getEnabledOperators();
    this.position = 0;

    while (this.position < this.source.length) {
      const ch = this.source.charAt(this.position);

      // 1. Ignorar espacios, tabulaciones y saltos de línea
      if (isWhitespace(ch)) {
        this.position++;
        continue;
      }

      // 2. Leer un número completo (uno o varios dígitos y posible punto decimal)
      if (isDigit(ch) || ch === '.') {
        const start = this.position;
        try {
          tokens.push(this.readNumber());
          continue;
        } catch (cause) {
          const error = toExpressionError(cause);
          const badLexeme = this.source.slice(start, this.position) || ch;
          return {
            tokens,
            error,
            errorItem: {
              lexeme: badLexeme,
              position: start,
              code: error.code,
              message: error.message,
              reason: buildLexicalErrorReason(error),
            },
          };
        }
      }

      // 3. Buscar coincidencia con operadores habilitados en OPERATOR_TABLE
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

      // 4. Paréntesis de apertura y cierre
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

      // 5. Símbolo no reconocido → detener inmediatamente (RF04)
      const allowed = enabledOps.map((o) => o.inputSymbol).join(' ');
      const error = new ExpressionError(
        'INVALID_CHARACTER',
        `El símbolo '${ch}' (columna ${this.position + 1}) no está reconocido: solo se admiten números, paréntesis y operadores ${allowed}.`,
        this.position,
      );
      return {
        tokens,
        error,
        errorItem: {
          lexeme: ch,
          position: this.position,
          code: error.code,
          message: error.message,
          reason: buildLexicalErrorReason(error),
        },
      };
    }

    return { tokens, error: null, errorItem: null };
  }

  /** Busca la coincidencia más larga contra los operadores habilitados en `OPERATOR_TABLE`. */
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
