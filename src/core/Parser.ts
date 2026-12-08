import type { ParenPair, SyntaxBreakdown, SyntaxCheckItem } from './analysisDiagnostics';
import { ExpressionError, toExpressionError } from './errors';
import { formatInfo } from './format';
import { TreeNode } from './Node';
import { OPERATOR_TABLE, PARSER_RULES, type Operator } from './operators';
import { Stack } from './Stack';
import type { Token, TokenType } from './Token';

/** Resultado completo del análisis sintáctico: árbol construido + desglose de las 4 verificaciones. */
export interface ParserResult {
  readonly root: TreeNode | null;
  readonly error: ExpressionError | null;
  readonly breakdown: SyntaxBreakdown;
}

interface OpenParenEntry {
  readonly position: number;
  readonly tokenIndex: number;
}

/**
 * Fase 2 — Analizador sintáctico básico (Parser).
 *
 * Verifica la estructura de la secuencia de tokens mediante 4 pasos claros
 * (sin gramáticas formales complejas ni autómatas finitos):
 *  1. Expresión no vacía.
 *  2. Balanceo y ubicación de paréntesis (utilizando nuestra clase `Stack`).
 *  3. Reglas de secuencia entre tokens contiguos (sin '()', sin operadores o
 *     operandos consecutivos, sin multiplicación implícita, operandos completos).
 *  4. Construcción del Árbol Binario de Expresión respetando precedencia y asociatividad:
 *       1) ( )          — Agrupación
 *       2) ^            — Derecha → Izquierda (nivel interno 3)
 *       3) *, /, %      — Izquierda → Derecha (nivel interno 2)
 *       4) +, -         — Izquierda → Derecha (nivel interno 1)
 */
export class Parser {
  private readonly tokens: readonly Token[];
  private current = 0;
  private nextId = 0;

  constructor(tokens: readonly Token[]) {
    this.tokens = tokens;
  }

  /** Versión estándar: devuelve la raíz del árbol o lanza `ExpressionError`. */
  parse(): TreeNode {
    const result = this.parseWithReport();
    if (result.error || !result.root) {
      throw result.error ?? new ExpressionError('MALFORMED_TREE', 'No se pudo construir el árbol.');
    }
    return result.root;
  }

  /**
   * Ejecuta las 4 verificaciones sintácticas en orden y devuelve tanto el árbol
   * como un reporte paso a paso (`SyntaxBreakdown`) para mostrar en la interfaz.
   */
  parseWithReport(): ParserResult {
    this.current = 0;
    this.nextId = 0;

    const checks: SyntaxCheckItem[] = [];
    let parenPairs: ParenPair[] = [];
    let maxParenDepth = 0;

    // ── Paso 1: Expresión no vacía ────────────────────────────────────
    try {
      this.assertNotEmpty();
      checks.push({
        id: 'not_empty',
        title: '1. Expresión no vacía',
        status: 'pass',
        summary: `${this.tokens.length} token${this.tokens.length === 1 ? '' : 's'} listo${this.tokens.length === 1 ? '' : 's'} para validar.`,
        detail: `La fase léxica entregó ${this.tokens.length} unidad${this.tokens.length === 1 ? '' : 'es'} válida${this.tokens.length === 1 ? '' : 's'}; el analizador sintáctico puede continuar.`,
        relatedTokenIndices: [],
      });
    } catch (cause) {
      const error = toExpressionError(cause);
      checks.push({
        id: 'not_empty',
        title: '1. Expresión no vacía',
        status: 'fail',
        summary: 'No hay tokens para analizar.',
        detail: error.message,
        relatedTokenIndices: [],
      });
      return {
        root: null,
        error,
        breakdown: {
          checks: [...checks, ...this.skippedRemaining(['parentheses_balance', 'token_sequence', 'precedence_tree'])],
          parenPairs: [],
          maxParenDepth: 0,
          rootSummary: null,
        },
      };
    }

    // ── Paso 2: Balanceo de paréntesis mediante Pila LIFO ─────────────
    try {
      const balance = this.assertBalancedParentheses();
      parenPairs = balance.pairs;
      maxParenDepth = balance.maxDepth;
      const pairList = parenPairs.map((p) => `(col. ${p.openPos + 1} ↔ col. ${p.closePos + 1})`).join(', ');
      checks.push({
        id: 'parentheses_balance',
        title: '2. Balanceo de paréntesis (Pila)',
        status: 'pass',
        summary:
          parenPairs.length === 0
            ? 'Sin paréntesis en la expresión.'
            : `${parenPairs.length} par${parenPairs.length === 1 ? '' : 'es'} balanceado${parenPairs.length === 1 ? '' : 's'} (profundidad máx. ${maxParenDepth}).`,
        detail:
          parenPairs.length === 0
            ? 'La pila auxiliar de paréntesis inició y terminó vacía porque no hay signos de agrupación.'
            : `Cada '(' se apiló con PUSH y se emparejó con POP al leer ')': ${pairList}. Al final la pila quedó vacía.`,
        relatedTokenIndices: parenPairs.flatMap((p) => [p.openIndex, p.closeIndex]),
      });
    } catch (cause) {
      const error = toExpressionError(cause);
      const failingIdx = this.findTokenIndexByPosition(error.position);
      checks.push({
        id: 'parentheses_balance',
        title: '2. Balanceo de paréntesis (Pila)',
        status: 'fail',
        summary: 'Paréntesis sin pareja o mal ubicados.',
        detail: `${error.message} La pila de validación detectó un desbalance y detuvo la construcción del árbol.`,
        relatedTokenIndices: failingIdx !== null ? [failingIdx] : [],
      });
      return {
        root: null,
        error,
        breakdown: {
          checks: [...checks, ...this.skippedRemaining(['token_sequence', 'precedence_tree'])],
          parenPairs: [],
          maxParenDepth: 0,
          rootSummary: null,
        },
      };
    }

    // ── Paso 3: Reglas de secuencia entre tokens contiguos ────────────
    try {
      const transitions = Math.max(0, this.tokens.length - 1);
      this.assertValidTokenSequence();
      checks.push({
        id: 'token_sequence',
        title: '3. Secuencia válida de tokens',
        status: 'pass',
        summary: `Inicio, cierre y ${transitions} transici${transitions === 1 ? 'ón' : 'ones'} contigua${transitions === 1 ? '' : 's'} válidas.`,
        detail:
          'Se verificó que la expresión no inicia ni termina con operador binario, no tiene paréntesis vacíos (), no junta operadores/operandos seguidos y no usa multiplicación implícita.',
        relatedTokenIndices: [],
      });
    } catch (cause) {
      const error = toExpressionError(cause);
      const failingIdx = this.findTokenIndexByPosition(error.position);
      const related =
        failingIdx !== null && failingIdx > 0 && error.code !== 'EMPTY_PARENTHESES'
          ? [failingIdx - 1, failingIdx]
          : failingIdx !== null
            ? [failingIdx]
            : [];
      checks.push({
        id: 'token_sequence',
        title: '3. Secuencia válida de tokens',
        status: 'fail',
        summary: error.message,
        detail: `Regla infringida (${error.code}): ${error.message} En expresiones binarias cada operador debe tener un operando válido a su izquierda y a su derecha.`,
        relatedTokenIndices: related,
      });
      return {
        root: null,
        error,
        breakdown: {
          checks: [...checks, ...this.skippedRemaining(['precedence_tree'])],
          parenPairs,
          maxParenDepth,
          rootSummary: null,
        },
      };
    }

    // ── Paso 4: Precedencia, asociatividad y construcción del árbol ───
    try {
      const root = this.parsePrecedence(1);
      const leftover = this.peek();
      if (leftover) {
        throw new ExpressionError(
          'UNEXPECTED_TOKEN',
          `Símbolo inesperado '${leftover.lexeme}' en la columna ${leftover.position + 1}.`,
          leftover.position,
        );
      }

      const rootSummary = this.describeTreeHierarchy(root, parenPairs.length);
      checks.push({
        id: 'precedence_tree',
        title: '4. Precedencia y construcción del árbol',
        status: 'pass',
        summary: rootSummary.short,
        detail: rootSummary.long,
        relatedTokenIndices: root.tokenIndex !== null ? [root.tokenIndex] : [],
      });

      return {
        root,
        error: null,
        breakdown: {
          checks,
          parenPairs,
          maxParenDepth,
          rootSummary: rootSummary.short,
        },
      };
    } catch (cause) {
      const error = toExpressionError(cause);
      const failingIdx = this.findTokenIndexByPosition(error.position);
      checks.push({
        id: 'precedence_tree',
        title: '4. Precedencia y construcción del árbol',
        status: 'fail',
        summary: 'No se pudo formar un árbol binario válido.',
        detail: error.message,
        relatedTokenIndices: failingIdx !== null ? [failingIdx] : [],
      });
      return {
        root: null,
        error,
        breakdown: { checks, parenPairs, maxParenDepth, rootSummary: null },
      };
    }
  }

  // ── 1. Validaciones sintácticas básicas ──────────────────────────────

  private assertNotEmpty(): void {
    if (this.tokens.length === 0) {
      throw new ExpressionError('EMPTY_INPUT', 'Escribe una expresión aritmética para comenzar.');
    }
  }

  /**
   * Verifica balance y ubicación de paréntesis usando nuestra estructura `Stack`.
   * Devuelve además los pares emparejados y la profundidad máxima para el diagnóstico.
   */
  private assertBalancedParentheses(): { pairs: ParenPair[]; maxDepth: number } {
    const aperturas = new Stack<OpenParenEntry>();
    const pairs: ParenPair[] = [];
    let maxDepth = 0;

    for (let i = 0; i < this.tokens.length; i++) {
      const token = this.tokens[i]!;
      if (token.type === 'LPAREN') {
        aperturas.push({ position: token.position, tokenIndex: i });
        if (aperturas.size > maxDepth) maxDepth = aperturas.size;
      } else if (token.type === 'RPAREN') {
        if (aperturas.isEmpty()) {
          throw new ExpressionError(
            'UNBALANCED_PARENTHESES',
            `Paréntesis de cierre ')' mal ubicado en la columna ${token.position + 1}: no tiene un '(' previo.`,
            token.position,
          );
        }
        const depth = aperturas.size;
        const open = aperturas.pop();
        pairs.push({
          openIndex: open.tokenIndex,
          closeIndex: i,
          openPos: open.position,
          closePos: token.position,
          depth,
        });
      }
    }

    const pendiente = aperturas.top();
    if (pendiente !== null) {
      const faltan = aperturas.size;
      throw new ExpressionError(
        'UNBALANCED_PARENTHESES',
        `Falta${faltan > 1 ? 'n' : ''} ${faltan} paréntesis de cierre: '(' en la columna ${pendiente.position + 1} nunca se cierra.`,
        pendiente.position,
      );
    }

    // Ordenar pares por columna de apertura para lectura natural en el analizador
    pairs.sort((a, b) => a.openPos - b.openPos);
    return { pairs, maxDepth };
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
   *  - Asociatividad derecha (^): el operando derecho exige `precedence`
   *    (así `2 ^ 3 ^ 2` se agrupa como `2 ^ (3 ^ 2)`).
   */
  private parsePrecedence(minPrecedence: number): TreeNode {
    let izq = this.parsePrimary();

    while (true) {
      const token = this.peek();
      if (!token || token.type !== 'OPERATOR') break;

      const opKey = token.operator ?? (token.lexeme as Operator);
      const spec = OPERATOR_TABLE[opKey];
      if (spec.precedence < minPrecedence) break;

      const opTokenIndex = this.current;
      this.advance();
      const nextMinPrecedence = spec.associativity === 'right' ? spec.precedence : spec.precedence + 1;
      const der = this.parsePrecedence(nextMinPrecedence);
      izq = this.createNode(spec.symbol, izq, der, false, opTokenIndex);
    }

    return izq;
  }

  private parsePrimary(): TreeNode {
    const tokenIndex = this.current;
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
        return this.createNode(Number(token.lexeme), null, null, false, tokenIndex);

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

  // ── 3. Generación de explicaciones del árbol y utilidades ────────────

  /** Explica en lenguaje claro por qué quedó la raíz elegida y qué reglas de prioridad se aplicaron. */
  private describeTreeHierarchy(root: TreeNode, parenCount: number): { short: string; long: string } {
    if (!root.isOperator()) {
      const val = formatInfo(root.info, true);
      return {
        short: `Raíz hoja (${val}) sin operadores.`,
        long: `La expresión contiene un único valor numérico (${val}), que se coloca directamente como nodo raíz hoja.`,
      };
    }

    const op = root.info as Operator;
    const spec = OPERATOR_TABLE[op];
    const assoc = spec.associativity === 'right' ? 'derecha → izquierda' : 'izquierda → derecha';
    const hasPowerChain = this.tokens.filter((t) => t.operator === '^').length >= 2;
    const extras: string[] = [];

    if (parenCount > 0) {
      extras.push(
        `Los ${parenCount} par${parenCount === 1 ? '' : 'es'} de paréntesis forzaron subárboles prioritarios antes de los operadores externos.`,
      );
    }
    if (hasPowerChain) {
      extras.push('Las potencias encadenadas se agruparon de derecha a izquierda.');
    }

    return {
      short: `Raíz: ${spec.glyph} (${spec.tokenName}, prioridad ${spec.precedence}).`,
      long:
        `El operador '${spec.inputSymbol}' (${spec.tokenName}, precedencia ${spec.precedence}, ${assoc}) quedó como raíz del árbol porque es la operación de menor prioridad fuera de paréntesis y se evaluará al final.` +
        (extras.length > 0 ? ` ${extras.join(' ')}` : ''),
    };
  }

  private skippedRemaining(ids: readonly SyntaxCheckItem['id'][]): SyntaxCheckItem[] {
    const titles: Record<SyntaxCheckItem['id'], string> = {
      not_empty: '1. Expresión no vacía',
      parentheses_balance: '2. Balanceo de paréntesis (Pila)',
      token_sequence: '3. Secuencia válida de tokens',
      precedence_tree: '4. Precedencia y construcción del árbol',
    };
    return ids.map((id) => ({
      id,
      title: titles[id],
      status: 'skipped',
      summary: 'No ejecutada por error previo.',
      detail: 'Esta regla se omite porque una validación anterior ya detuvo el análisis sintáctico.',
      relatedTokenIndices: [],
    }));
  }

  private findTokenIndexByPosition(position: number | null): number | null {
    if (position === null) return null;
    const idx = this.tokens.findIndex((t) => t.position === position);
    return idx >= 0 ? idx : null;
  }

  private createNode(
    info: number | Operator,
    izq: TreeNode | null = null,
    der: TreeNode | null = null,
    synthetic = false,
    tokenIndex: number | null = null,
  ): TreeNode {
    return new TreeNode(`n${this.nextId++}`, info, izq, der, synthetic, tokenIndex);
  }

  private negate(operando: TreeNode): TreeNode {
    if (typeof operando.info === 'number') {
      return this.createNode(-operando.info, null, null, operando.synthetic, operando.tokenIndex);
    }
    const menosUno = this.createNode(-1, null, null, true, null);
    return this.createNode('*', menosUno, operando, true, null);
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
