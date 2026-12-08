import { ERROR_LABELS, toExpressionError, type ExpressionError } from './errors';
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
}

/**
 * Árbol Binario de Expresión.
 *
 * Encapsula el flujo:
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

  /** Construye el árbol. Lanza `ExpressionError` si la expresión es inválida. */
  static fromExpression(source: string): ExpressionTree {
    const tokens = new Lexer(source).tokenize();
    const root = new Parser(tokens).parse();
    return new ExpressionTree(source, tokens, root);
  }

  /**
   * Ejecuta análisis léxico y sintáctico paso a paso devolviendo siempre:
   *  - tokens reconocidos (si la fase léxica tuvo éxito),
   *  - árbol generado (si la fase sintáctica tuvo éxito),
   *  - estado detallado de cada fase de validación.
   * Nunca lanza excepciones no controladas.
   */
  static analyze(source: string): AnalysisResult {
    let tokens: Token[] = [];
    try {
      tokens = new Lexer(source).tokenize();
    } catch (cause) {
      const error = toExpressionError(cause);
      return {
        source,
        tokens: [],
        tree: null,
        error,
        validation: {
          lexical: { status: 'error', detail: `${ERROR_LABELS[error.code]}: ${error.message}` },
          syntax: { status: 'skipped', detail: 'Detenido por error léxico.' },
          evaluation: { status: 'skipped', detail: 'Detenida por error léxico.' },
        },
      };
    }

    const lexicalOk: PhaseValidation =
      tokens.length > 0
        ? { status: 'valid', detail: `${tokens.length} token${tokens.length === 1 ? '' : 's'} reconocido${tokens.length === 1 ? '' : 's'}.` }
        : { status: 'skipped', detail: 'Sin tokens (entrada vacía).' };

    try {
      const root = new Parser(tokens).parse();
      const tree = new ExpressionTree(source, tokens, root);
      return {
        source,
        tokens,
        tree,
        error: null,
        validation: {
          lexical: lexicalOk,
          syntax: { status: 'valid', detail: `Estructura válida (${tree.size()} nodos, altura ${tree.altura()}).` },
          evaluation: { status: 'pending', detail: 'Lista para evaluar con pila en posorden.' },
        },
      };
    } catch (cause) {
      const error = toExpressionError(cause);
      return {
        source,
        tokens,
        tree: null,
        error,
        validation: {
          lexical: lexicalOk,
          syntax: { status: 'error', detail: `${ERROR_LABELS[error.code]}: ${error.message}` },
          evaluation: { status: 'skipped', detail: 'Detenida por error sintáctico.' },
        },
      };
    }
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
