import { ExpressionError } from './errors';
import { TreeNode } from './Node';
import { OPERATOR_TABLE, PARSER_RULES, type Operator } from './operators';
import { Stack } from './Stack';
import type { Token, TokenType } from './Token';

/**
 * Analizador sintáctico básico basado en reglas de secuencia y precedencia
 * explícita (sin gramáticas formales ni autómatas finitos).
 *
 * Validaciones ejecutadas en orden:
 *  1. Expresión no vacía.
 *  2. Paréntesis balanceados y correctamente ubicados (mediante pila).
 *  3. Reglas de secuencia: sin paréntesis vacíos '()', sin operadores
 *     consecutivos, sin operandos consecutivos ni multiplicación implícita,
 *     y operandos completos para cada operador binario.
 *  4. Construcción del Árbol Binario de Expresión respetando:
 *       1) ( )
 *       2) ^         (derecha a izquierda)
 *       3) *, /, %   (izquierda a derecha)
 *       4) +, -      (izquierda a derecha)
 */
export class Parser {
  private readonly tokens: readonly Token[];
  private current = 0;
  private nextId = 0;

  constructor(tokens: readonly Token[]) {
    this.tokens = tokens;
  }

  parse(): TreeNode {
    this.current = 0;
    this.nextId = 0;

    this.assertNotEmpty();
    this.assertBalancedParentheses();
    this.assertValidTokenSequence();

    const root = this.parsePrecedence(1);

    const leftover = this.peek();
    if (leftover) {
      throw new ExpressionError(
        'UNEXPECTED_TOKEN',
        `Símbolo inesperado '${leftover.lexeme}' en la columna ${leftover.position + 1}.`,
        leftover.position,
      );
    }
    return root;
  }

  // ── 1. Validaciones sintácticas básicas ──────────────────────────────

  private assertNotEmpty(): void {
    if (this.tokens.length === 0) {
      throw new ExpressionError('EMPTY_INPUT', 'Escribe una expresión aritmética para comenzar.');
    }
  }

  /** Verifica balance y ubicación de paréntesis usando nuestra estructura Stack. */
  private assertBalancedParentheses(): void {
    const aperturas = new Stack<number>();
    for (const token of this.tokens) {
      if (token.type === 'LPAREN') {
        aperturas.push(token.position);
      } else if (token.type === 'RPAREN') {
        if (aperturas.isEmpty()) {
          throw new ExpressionError(
            'UNBALANCED_PARENTHESES',
            `Paréntesis de cierre ')' mal ubicado en la columna ${token.position + 1}: no tiene un '(' previo.`,
            token.position,
          );
        }
        aperturas.pop();
      }
    }
    const pendiente = aperturas.top();
    if (pendiente !== null) {
      const faltan = aperturas.size;
      throw new ExpressionError(
        'UNBALANCED_PARENTHESES',
        `Falta${faltan > 1 ? 'n' : ''} ${faltan} paréntesis de cierre: '(' en la columna ${pendiente + 1} nunca se cierra.`,
        pendiente,
      );
    }
  }

  /** Valida cada transición entre tokens contiguos según las reglas de sintaxis básica. */
  private assertValidTokenSequence(): void {
    const first = this.tokens[0]!;
    if (first.type === 'OPERATOR' && !this.isAllowedUnary(first)) {
      throw new ExpressionError(
        'MISSING_OPERAND',
        `La expresión no puede iniciar con el operador binario '${first.lexeme}' (columna ${first.position + 1}).`,
        first.position,
      );
    }

    const last = this.tokens[this.tokens.length - 1]!;
    if (last.type === 'OPERATOR') {
      throw new ExpressionError(
        'MISSING_OPERAND',
        `La expresión termina en '${last.lexeme}' (columna ${last.position + 1}): falta el operando derecho.`,
        last.position,
      );
    }

    for (let i = 0; i < this.tokens.length - 1; i++) {
      const prev = this.tokens[i]!;
      const next = this.tokens[i + 1]!;

      if (prev.type === 'LPAREN' && next.type === 'RPAREN') {
        throw new ExpressionError(
          'EMPTY_PARENTHESES',
          `Paréntesis vacíos '()' en la columna ${prev.position + 1}.`,
          prev.position,
        );
      }

      if (prev.type === 'LPAREN' && next.type === 'OPERATOR' && !this.isAllowedUnary(next)) {
        throw new ExpressionError(
          'MISSING_OPERAND',
          `Falta el operando izquierdo antes del operador '${next.lexeme}' (columna ${next.position + 1}).`,
          next.position,
        );
      }

      if (prev.type === 'OPERATOR' && next.type === 'OPERATOR') {
        throw new ExpressionError(
          'CONSECUTIVE_OPERATORS',
          `Operadores consecutivos '${prev.lexeme}' y '${next.lexeme}' en la columna ${next.position + 1}.`,
          next.position,
        );
      }

      if (prev.type === 'OPERATOR' && next.type === 'RPAREN') {
        throw new ExpressionError(
          'MISSING_OPERAND',
          `Falta el operando derecho para '${prev.lexeme}' antes de ')' (columna ${next.position + 1}).`,
          next.position,
        );
      }

      if (prev.type === 'NUMBER' && next.type === 'NUMBER') {
        throw new ExpressionError(
          'CONSECUTIVE_OPERANDS',
          `Operandos consecutivos '${prev.lexeme}' y '${next.lexeme}' sin operador (columna ${next.position + 1}).`,
          next.position,
        );
      }

      if (
        (prev.type === 'NUMBER' && next.type === 'LPAREN') ||
        (prev.type === 'RPAREN' && next.type === 'NUMBER') ||
        (prev.type === 'RPAREN' && next.type === 'LPAREN')
      ) {
        throw new ExpressionError(
          'CONSECUTIVE_OPERANDS',
          `Multiplicación implícita no permitida entre '${prev.lexeme}' y '${next.lexeme}' (columna ${next.position + 1}): escribe '*' explícitamente.`,
          next.position,
        );
      }
    }
  }

  private isAllowedUnary(token: Token): boolean {
    const op = token.operator ?? token.lexeme;
    return PARSER_RULES.allowUnarySign && (op === '+' || op === '-');
  }

  // ── 2. Construcción del árbol por niveles de precedencia ─────────────

  /**
   * Construye el subárbol respetando `OPERATOR_TABLE[op].precedence` y
   * `OPERATOR_TABLE[op].associativity`:
   *  - Asociatividad izquierda: el operando derecho exige `precedence + 1`.
   *  - Asociatividad derecha (^): el operando derecho exige `precedence`.
   */
  private parsePrecedence(minPrecedence: number): TreeNode {
    let izq = this.parsePrimary();

    while (true) {
      const token = this.peek();
      if (!token || token.type !== 'OPERATOR') break;

      const opKey = token.operator ?? (token.lexeme as Operator);
      const spec = OPERATOR_TABLE[opKey];
      if (spec.precedence < minPrecedence) break;

      this.advance();
      const nextMinPrecedence = spec.associativity === 'right' ? spec.precedence : spec.precedence + 1;
      const der = this.parsePrecedence(nextMinPrecedence);
      izq = this.createNode(spec.symbol, izq, der);
    }

    return izq;
  }

  private parsePrimary(): TreeNode {
    const token = this.peek();

    if (!token) {
      const last = this.tokens[this.tokens.length - 1];
      throw new ExpressionError(
        'MISSING_OPERAND',
        `La expresión termina en '${last?.lexeme ?? ''}': falta el operando derecho.`,
        last ? last.position : null,
      );
    }

    switch (token.type) {
      case 'NUMBER':
        this.advance();
        return this.createNode(Number(token.lexeme));

      case 'LPAREN': {
        this.advance();
        const node = this.parsePrecedence(1);
        this.consume('RPAREN', `Se esperaba ')' para cerrar el paréntesis de la columna ${token.position + 1}.`);
        return node;
      }

      case 'OPERATOR':
        if (this.isAllowedUnary(token)) {
          this.advance();
          const operando = this.parsePrimary();
          return token.lexeme === '-' ? this.negate(operando) : operando;
        }
        throw new ExpressionError(
          'MISSING_OPERAND',
          `Falta un operando antes del operador '${token.lexeme}' (columna ${token.position + 1}).`,
          token.position,
        );

      case 'RPAREN':
        throw new ExpressionError(
          'MISSING_OPERAND',
          `Se esperaba un operando antes de ')' en la columna ${token.position + 1}.`,
          token.position,
        );
    }
  }

  // ── 3. Utilidades de nodos y lectura de tokens ───────────────────────

  private createNode(
    info: number | Operator,
    izq: TreeNode | null = null,
    der: TreeNode | null = null,
    synthetic = false,
  ): TreeNode {
    return new TreeNode(`n${this.nextId++}`, info, izq, der, synthetic);
  }

  private negate(operando: TreeNode): TreeNode {
    if (typeof operando.info === 'number') {
      return this.createNode(-operando.info, null, null, operando.synthetic);
    }
    const menosUno = this.createNode(-1, null, null, true);
    return this.createNode('*', menosUno, operando, true);
  }

  private peek(): Token | undefined {
    return this.tokens[this.current];
  }

  private advance(): Token | undefined {
    const token = this.peek();
    if (token) this.current++;
    return token;
  }

  private consume(type: TokenType, message: string): Token {
    const token = this.peek();
    if (token?.type === type) {
      this.current++;
      return token;
    }
    throw new ExpressionError('UNEXPECTED_TOKEN', message, token?.position ?? null);
  }
}
