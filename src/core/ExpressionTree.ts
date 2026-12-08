import {
  summarizeTokenCounts,
  type LexicalBreakdown,
  type SyntaxBreakdown,
} from './analysisDiagnostics';
import { ERROR_LABELS, type ExpressionError } from './errors';
import { formatInfo } from './format';
import { Lexer } from './Lexer';
import type { TreeNode } from './Node';
import { Parser } from './Parser';
import type { Token } from './Token';
import { altura, inorden, inordenConAgrupacion, inordenParentizado, posorden, preorden } from './traversals';

export type PhaseStatus = 'valid' | 'error' | 'skipped' | 'pending';

export interface PhaseValidation {
  readonly status: PhaseStatus;
  readonly detail: string;
}

export interface ValidationReport {
  readonly lexical: PhaseValidation;
  readonly syntax: PhaseValidation;
  readonly evaluation: PhaseValidation;
}

export interface AnalysisResult {
  readonly source: string;
  readonly tokens: readonly Token[];
  readonly tree: ExpressionTree | null;
  readonly error: ExpressionError | null;
  readonly validation: ValidationReport;
  /** Desglose detallado de la Fase 1 (Léxico): tokens escaneados, conteo y símbolo de error si aplica. */
  readonly lexical: LexicalBreakdown;
  /** Desglose detallado de la Fase 2 (Sintáctico): checklist de las 4 reglas y pares de paréntesis. */
  readonly syntax: SyntaxBreakdown;
}

/**
 * Árbol Binario de Expresión.
 *
 * Coordina el flujo principal del proyecto:
 *   cadena → Lexer (tokens) → Parser (validación sintáctica + árbol) → recorridos
 */
export class ExpressionTree {
  readonly source: string;
  readonly tokens: readonly Token[];
  readonly root: TreeNode;

  private constructor(source: string, tokens: readonly Token[], root: TreeNode) {
    this.source = source;
    this.tokens = tokens;
    this.root = root;
  }

  /** Construye el árbol directamente. Lanza `ExpressionError` si la expresión es inválida. */
  static fromExpression(source: string): ExpressionTree {
    const tokens = new Lexer(source).tokenize();
    const root = new Parser(tokens).parse();
    return new ExpressionTree(source, tokens, root);
  }

  /**
   * Ejecuta análisis léxico y sintáctico devolviendo siempre un reporte completo:
   *  - `tokens`: tokens reconocidos (vacío si hubo error léxico, cumpliendo RF04),
   *  - `lexical` y `syntax`: diagnósticos detallados para el panel Analizador,
   *  - `tree`: árbol generado si ambas fases fueron válidas,
   *  - `validation`: estado resumido por fase (Léxico, Sintáctico, Evaluación).
   * Nunca lanza excepciones no controladas.
   */
  static analyze(source: string): AnalysisResult {
    // ── Fase 1: Análisis léxico ───────────────────────────────────────
    const lexTrace = new Lexer(source).tokenizeWithTrace();
    const lexical: LexicalBreakdown = {
      scannedTokens: lexTrace.tokens,
      counts: summarizeTokenCounts(lexTrace.tokens),
      errorItem: lexTrace.errorItem,
    };

    if (lexTrace.error) {
      const error = lexTrace.error;
      return {
        source,
        tokens: [],
        tree: null,
        error,
        lexical,
        syntax: {
          checks: [
            {
              id: 'not_empty',
              title: '1. Expresión no vacía',
              status: 'skipped',
              summary: 'Detenido por error léxico.',
              detail: 'El análisis sintáctico no se ejecuta hasta corregir el símbolo inválido en la fase léxica.',
              relatedTokenIndices: [],
            },
            {
              id: 'parentheses_balance',
              title: '2. Balanceo de paréntesis (Pila)',
              status: 'skipped',
              summary: 'Detenido por error léxico.',
              detail: 'Omitida por detención en Fase 1.',
              relatedTokenIndices: [],
            },
            {
              id: 'token_sequence',
              title: '3. Secuencia válida de tokens',
              status: 'skipped',
              summary: 'Detenido por error léxico.',
              detail: 'Omitida por detención en Fase 1.',
              relatedTokenIndices: [],
            },
            {
              id: 'precedence_tree',
              title: '4. Precedencia y construcción del árbol',
              status: 'skipped',
              summary: 'Detenido por error léxico.',
              detail: 'Omitida por detención en Fase 1.',
              relatedTokenIndices: [],
            },
          ],
          parenPairs: [],
          maxParenDepth: 0,
          rootSummary: null,
        },
        validation: {
          lexical: { status: 'error', detail: `${ERROR_LABELS[error.code]}: ${error.message}` },
          syntax: { status: 'skipped', detail: 'Detenido por error léxico.' },
          evaluation: { status: 'skipped', detail: 'Detenida por error léxico.' },
        },
      };
    }

    const tokens = lexTrace.tokens;
    const lexicalOk: PhaseValidation =
      tokens.length > 0
        ? { status: 'valid', detail: `${tokens.length} token${tokens.length === 1 ? '' : 's'} reconocido${tokens.length === 1 ? '' : 's'}.` }
        : { status: 'skipped', detail: 'Sin tokens (entrada vacía).' };

    // ── Fase 2: Análisis sintáctico y construcción del árbol ──────────
    const parsed = new Parser(tokens).parseWithReport();
    if (parsed.error || !parsed.root) {
      const error = parsed.error!;
      return {
        source,
        tokens,
        tree: null,
        error,
        lexical,
        syntax: parsed.breakdown,
        validation: {
          lexical: lexicalOk,
          syntax: { status: 'error', detail: `${ERROR_LABELS[error.code]}: ${error.message}` },
          evaluation: { status: 'skipped', detail: 'Detenida por error sintáctico.' },
        },
      };
    }

    const tree = new ExpressionTree(source, tokens, parsed.root);
    return {
      source,
      tokens,
      tree,
      error: null,
      lexical,
      syntax: parsed.breakdown,
      validation: {
        lexical: lexicalOk,
        syntax: { status: 'valid', detail: `Estructura válida (${tree.size()} nodos, altura ${tree.altura()}).` },
        evaluation: { status: 'pending', detail: 'Lista para evaluar con pila en posorden.' },
      },
    };
  }

  preorden(): TreeNode[] {
    return preorden(this.root);
  }

  inorden(): TreeNode[] {
    return inorden(this.root);
  }

  posorden(): TreeNode[] {
    return posorden(this.root);
  }

  inordenConAgrupacion(): string {
    return inordenConAgrupacion(this.root, (n) => formatInfo(n.info));
  }

  inordenParentizado(): string {
    return inordenParentizado(this.root, (n) => formatInfo(n.info));
  }

  altura(): number {
    return altura(this.root);
  }

  size(): number {
    return this.preorden().length;
  }
}
