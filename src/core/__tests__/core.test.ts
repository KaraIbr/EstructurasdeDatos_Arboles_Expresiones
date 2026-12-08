import { describe, expect, it } from 'vitest';
import {
  EDGE_TEST_CASES,
  ExpressionError,
  ExpressionTree,
  Lexer,
  PROJECT_TEST_CASES,
  Stack,
  TreeNode,
  createHistoryRecord,
  describeToken,
  evaluateNotations,
  evaluatePostorder,
  evaluatePostorderNodes,
  formatHistoryTxt,
  formatInfo,
} from '../index';

const seq = (nodes: TreeNode[]) => nodes.map((n) => formatInfo(n.info)).join(' ');

function evaluate(expr: string) {
  return evaluatePostorder(ExpressionTree.fromExpression(expr));
}

function expectError(fn: () => unknown, code: string) {
  try {
    fn();
  } catch (e) {
    expect(e).toBeInstanceOf(ExpressionError);
    expect((e as ExpressionError).code).toBe(code);
    return;
  }
  throw new Error(`Se esperaba el error ${code}`);
}

describe('Stack (LIFO)', () => {
  it('push / pop / peek / top / isEmpty respetan LIFO', () => {
    const s = new Stack<number>();
    expect(s.isEmpty()).toBe(true);
    expect(s.peek()).toBeNull();
    expect(s.top()).toBeNull();
    s.push(1);
    s.push(2);
    s.push(3);
    expect(s.isEmpty()).toBe(false);
    expect(s.top()).toBe(3);
    expect(s.peek()).toBe(3);
    expect(s.toArray()).toEqual([1, 2, 3]);
    expect(s.pop()).toBe(3);
    expect(s.pop()).toBe(2);
    expect(s.size).toBe(1);
    expect(s.pop()).toBe(1);
    expect(s.isEmpty()).toBe(true);
  });

  it('pop sobre pila vacía lanza STACK_UNDERFLOW', () => {
    expectError(() => new Stack<number>().pop(), 'STACK_UNDERFLOW');
  });
});

describe('Análisis léxico básico (Lexer)', () => {
  it('clasifica cada operador de forma diferenciada (ejemplo oficial 12+3^2)', () => {
    const tokens = new Lexer('12+3^2').tokenize();
    expect(tokens.map((t) => [t.lexeme, t.tokenName])).toEqual([
      ['12', 'NÚMERO'],
      ['+', 'SUMA'],
      ['3', 'NÚMERO'],
      ['^', 'POTENCIA'],
      ['2', 'NÚMERO'],
    ]);
  });

  it('reconoce todos los símbolos obligatorios y distingue cada token', () => {
    const tokens = new Lexer(' (124 + 3.75 - 2) * 8 / 4 ^ 2 % 5 ').tokenize();
    expect(tokens.map((t) => t.tokenName)).toEqual([
      'PARÉNTESIS_APERTURA',
      'NÚMERO',
      'SUMA',
      'NÚMERO',
      'RESTA',
      'NÚMERO',
      'PARÉNTESIS_CIERRE',
      'MULTIPLICACIÓN',
      'NÚMERO',
      'DIVISIÓN',
      'NÚMERO',
      'POTENCIA',
      'NÚMERO',
      'MÓDULO',
      'NÚMERO',
    ]);
  });

  it('detiene el procesamiento con error léxico ante símbolos no reconocidos (CP10: 5 @ 3)', () => {
    expectError(() => new Lexer('5 @ 3').tokenize(), 'INVALID_CHARACTER');
    expectError(() => new Lexer('5 + a').tokenize(), 'INVALID_CHARACTER');

    const analysis = ExpressionTree.analyze('5 @ 3');
    expect(analysis.tree).toBeNull();
    expect(analysis.tokens).toEqual([]);
    expect(analysis.error?.code).toBe('INVALID_CHARACTER');
    expect(analysis.error?.phase).toBe('LEXICAL');
    expect(analysis.validation.lexical.status).toBe('error');
    expect(analysis.validation.syntax.status).toBe('skipped');
  });

  it('rechaza números mal formados', () => {
    expectError(() => new Lexer('1.2.3').tokenize(), 'INVALID_NUMBER');
    expectError(() => new Lexer('5.').tokenize(), 'INVALID_NUMBER');
    expectError(() => new Lexer('.').tokenize(), 'INVALID_NUMBER');
  });
});

describe('Casos de prueba obligatorios oficiales (CP01–CP14)', () => {
  it('verifica los 14 casos oficiales de la sección 8 del documento FP34', () => {
    expect(PROJECT_TEST_CASES).toHaveLength(14);
    for (const tc of PROJECT_TEST_CASES) {
      const analysis = ExpressionTree.analyze(tc.expr);
      if (tc.expectedResult !== undefined) {
        expect(analysis.error, `${tc.id} (${tc.expr}) no debía fallar`).toBeNull();
        expect(analysis.tree).not.toBeNull();
        const trace = evaluatePostorder(analysis.tree!);
        expect(trace.error, `${tc.id} (${tc.expr}) error de evaluación`).toBeNull();
        expect(trace.result, `${tc.id} (${tc.expr})`).toBeCloseTo(tc.expectedResult, 10);
      } else if (tc.expectedError !== undefined) {
        if (analysis.error) {
          expect(analysis.error.code, `${tc.id} (${tc.expr})`).toBe(tc.expectedError);
        } else {
          const trace = evaluatePostorder(analysis.tree!);
          expect(trace.result, `${tc.id} (${tc.expr})`).toBeNull();
          expect(trace.error?.code, `${tc.id} (${tc.expr})`).toBe(tc.expectedError);
        }
      }
    }
  });

  it('CP08: 2 ^ 3 ^ 2 = 512 (potencia derecha a izquierda)', () => {
    const tree = ExpressionTree.fromExpression('2 ^ 3 ^ 2');
    expect(tree.inordenParentizado()).toBe('(2 ^ (3 ^ 2))');
    expect(tree.inordenConAgrupacion()).toBe('2 ^ 3 ^ 2');
    expect(seq(tree.preorden())).toBe('^ 2 ^ 3 2');
    expect(seq(tree.posorden())).toBe('2 3 2 ^ ^');
    expect(evaluatePostorder(tree).result).toBe(512);
    expect(evaluate('(2 ^ 3) ^ 2').result).toBe(64);
    expect(ExpressionTree.fromExpression('(2 ^ 3) ^ 2').inordenConAgrupacion()).toBe('(2 ^ 3) ^ 2');
  });

  it('CP09 / Ejemplo sección 6: (5 + 3) ^ 2 % 10 = 4 con recorridos y traza exactos', () => {
    const tree = ExpressionTree.fromExpression('(5 + 3) ^ 2 % 10');
    expect(tree.inordenConAgrupacion()).toBe('(5 + 3) ^ 2 % 10');
    expect(seq(tree.preorden())).toBe('% ^ + 5 3 2 10');
    expect(seq(tree.posorden())).toBe('5 3 + 2 ^ 10 %');

    const trace = evaluatePostorder(tree);
    expect(trace.result).toBe(4);
    const powStep = trace.steps.find((s) => s.operator === '^');
    expect(powStep).toMatchObject({ derecho: 2, izquierdo: 8, result: 64 });
    const modStep = trace.steps.find((s) => s.operator === '%');
    expect(modStep).toMatchObject({ derecho: 10, izquierdo: 64, result: 4 });
    expect(modStep?.log).toBe('POP(10), POP(64) → 64 % 10 = 4 → PUSH(4)');
  });

  it('orden riguroso de POPs (1er POP = derecho, 2do POP = izquierdo)', () => {
    const trace = evaluate('(18 - 6) / (2 + 1)');
    expect(trace.result).toBe(4);
    const resta = trace.steps.find((s) => s.operator === '-');
    expect(resta).toMatchObject({ derecho: 6, izquierdo: 18, result: 12 });
    const div = trace.steps.find((s) => s.operator === '/');
    expect(div).toMatchObject({ derecho: 3, izquierdo: 12, result: 4 });
  });

  it('precedencia y asociatividad en ejemplos de la sección 3', () => {
    expect(evaluate('2 + 3 ^ 2').result).toBe(11);
    expect(evaluate('(2 + 3) ^ 2').result).toBe(25);
    expect(evaluate('2 ^ 3 ^ 2').result).toBe(512);
    expect(evaluate('16 / 4 % 3 * 2').result).toBe(2);
    expect(evaluate('8 - 2 - 1').result).toBe(5);
  });

  it('CP13 y CP14: división y módulo entre cero controlados', () => {
    const divZero = evaluate('10 / 0');
    expect(divZero.result).toBeNull();
    expect(divZero.error?.code).toBe('DIVISION_BY_ZERO');
    expect(divZero.error?.phase).toBe('EVALUATION');
    expect(divZero.steps.at(-1)?.kind).toBe('ERROR');

    const modZero = evaluate('10 % 0');
    expect(modZero.result).toBeNull();
    expect(modZero.error?.code).toBe('MODULO_BY_ZERO');
    expect(modZero.error?.phase).toBe('EVALUATION');
    expect(modZero.steps.at(-1)?.kind).toBe('ERROR');
  });
});

describe('Casos borde sintácticos y de evaluación', () => {
  it('verifica el catálogo de casos borde (vacío, (), operandos consecutivos, mult. implícita, 5 +)', () => {
    for (const tc of EDGE_TEST_CASES) {
      const analysis = ExpressionTree.analyze(tc.expr);
      expect(analysis.tree, `${tc.id} (${tc.expr})`).toBeNull();
      expect(analysis.error?.code, `${tc.id} (${tc.expr})`).toBe(tc.expectedError);
    }
  });

  it('detecta paréntesis mal ubicados, vacíos y sin cerrar', () => {
    expectError(() => ExpressionTree.fromExpression(''), 'EMPTY_INPUT');
    expectError(() => ExpressionTree.fromExpression('   '), 'EMPTY_INPUT');
    expectError(() => ExpressionTree.fromExpression('()'), 'EMPTY_PARENTHESES');
    expectError(() => ExpressionTree.fromExpression('(8 + 2'), 'UNBALANCED_PARENTHESES');
    expectError(() => ExpressionTree.fromExpression('5 + 3)'), 'UNBALANCED_PARENTHESES');
    expectError(() => ExpressionTree.fromExpression(')('), 'UNBALANCED_PARENTHESES');
  });

  it('detecta operadores consecutivos, operandos faltantes y multiplicación implícita', () => {
    expectError(() => ExpressionTree.fromExpression('5 + * 3'), 'CONSECUTIVE_OPERATORS');
    expectError(() => ExpressionTree.fromExpression('8 + * 2'), 'CONSECUTIVE_OPERATORS');
    expectError(() => ExpressionTree.fromExpression('5++3'), 'CONSECUTIVE_OPERATORS');
    expectError(() => ExpressionTree.fromExpression('5+-3'), 'CONSECUTIVE_OPERATORS');
    expectError(() => ExpressionTree.fromExpression('5 +'), 'MISSING_OPERAND');
    expectError(() => ExpressionTree.fromExpression('* 5'), 'MISSING_OPERAND');
    expectError(() => ExpressionTree.fromExpression('5 3'), 'CONSECUTIVE_OPERANDS');
    expectError(() => ExpressionTree.fromExpression('5(3 + 2)'), 'CONSECUTIVE_OPERANDS');
    expectError(() => ExpressionTree.fromExpression('(5)(3)'), 'CONSECUTIVE_OPERANDS');
  });

  it('conserva tokens léxicos cuando falla solo la fase sintáctica (CP12: (5 + 3)', () => {
    const analysis = ExpressionTree.analyze('(5 + 3');
    expect(analysis.tokens.map((t) => t.tokenName)).toEqual([
      'PARÉNTESIS_APERTURA',
      'NÚMERO',
      'SUMA',
      'NÚMERO',
    ]);
    expect(analysis.validation.lexical.status).toBe('valid');
    expect(analysis.validation.syntax.status).toBe('error');
    expect(analysis.validation.evaluation.status).toBe('skipped');
  });

  it('controla pila insuficiente (STACK_UNDERFLOW) y desbordamiento numérico (NON_EVALUABLE_RESULT)', () => {
    const underflow = evaluatePostorderNodes([new TreeNode('a', 5), new TreeNode('b', '+')]);
    expect(underflow.result).toBeNull();
    expect(underflow.error?.code).toBe('STACK_UNDERFLOW');
    expect(underflow.steps.at(-1)?.kind).toBe('ERROR');

    const overflow = evaluate('10 ^ 400');
    expect(overflow.result).toBeNull();
    expect(overflow.error?.code).toBe('NON_EVALUABLE_RESULT');
  });

  it('compara notaciones y genera historial .txt para CP09', () => {
    const tree = ExpressionTree.fromExpression('(5 + 3) ^ 2 % 10');
    const values = evaluateNotations(tree);
    expect(values.prefija).toEqual({ value: 4 });
    expect(values.posfija).toEqual({ value: 4 });
    expect(values.infija).toEqual({ value: 4 });

    const trace = evaluatePostorder(tree);
    const rec = createHistoryRecord(tree, trace, new Date(2026, 11, 5, 17, 5, 0));
    expect(rec.result).toBe(4);
    const txt = formatHistoryTxt([rec]);
    expect(txt).toContain('PROYECTO FINAL');
    expect(txt).toContain('Entrada (Input)   : (5 + 3) ^ 2 % 10');
    expect(txt).toContain('Resultado Final   : 4');
  });
});

describe('Desglose detallado del Analizador Léxico y Sintáctico', () => {
  it('conserva tokens escaneados antes del fallo léxico y detalla el carácter inválido (CP10: 5 @ 3)', () => {
    const analysis = ExpressionTree.analyze('5 @ 3');
    // Regla RF04: tokens públicos quedan vacíos al detenerse el flujo
    expect(analysis.tokens).toEqual([]);
    // Diagnóstico: conserva el '5' previo y registra el '@' en columna 3 (base 0 = 2)
    expect(analysis.lexical.scannedTokens.map((t) => t.lexeme)).toEqual(['5']);
    expect(analysis.lexical.errorItem?.lexeme).toBe('@');
    expect(analysis.lexical.errorItem?.position).toBe(2);
    expect(analysis.syntax.checks.every((c) => c.status === 'skipped')).toBe(true);
  });

  it('reporta las 4 verificaciones sintácticas, pares de paréntesis y enlace tokenIndex en CP09', () => {
    const analysis = ExpressionTree.analyze('(5 + 3) ^ 2 % 10');
    expect(analysis.error).toBeNull();
    expect(analysis.syntax.checks.map((c) => c.status)).toEqual(['pass', 'pass', 'pass', 'pass']);
    expect(analysis.syntax.parenPairs).toHaveLength(1);
    expect(analysis.syntax.parenPairs[0]).toMatchObject({ openIndex: 0, closeIndex: 4, depth: 1 });
    expect(analysis.syntax.maxParenDepth).toBe(1);
    expect(analysis.syntax.rootSummary).toContain('MÓDULO');

    // Cada nodo no sintético apunta a su token original para resaltado cruzado
    const root = analysis.tree!.root;
    expect(root.info).toBe('%');
    expect(root.tokenIndex).toBe(7);

    // describeToken genera explicaciones dinámicas desde OPERATOR_TABLE y pares de paréntesis
    const powerDesc = describeToken(analysis.tokens[5]!, 5, analysis.syntax.parenPairs);
    expect(powerDesc.category).toBe('Operador binario');
    expect(powerDesc.role).toContain('Derecha → Izquierda');

    const lparenDesc = describeToken(analysis.tokens[0]!, 0, analysis.syntax.parenPairs);
    expect(lparenDesc.pairTokenIndex).toBe(4);
  });

  it('identifica la regla exacta infringida en errores sintácticos (CP11 y CP12)', () => {
    const cp11 = ExpressionTree.analyze('8 + * 2');
    expect(cp11.syntax.checks.map((c) => c.status)).toEqual(['pass', 'pass', 'fail', 'skipped']);
    expect(cp11.syntax.checks[2]?.detail).toContain('CONSECUTIVE_OPERATORS');

    const cp12 = ExpressionTree.analyze('(5 + 3');
    expect(cp12.syntax.checks.map((c) => c.status)).toEqual(['pass', 'fail', 'skipped', 'skipped']);
    expect(cp12.syntax.checks[1]?.relatedTokenIndices).toEqual([0]);
  });
});
