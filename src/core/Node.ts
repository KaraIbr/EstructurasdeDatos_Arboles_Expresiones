import type { INode } from './contracts';
import type { Operator } from './Token';

/** Contenido de un nodo: un operando numérico (hoja) o un operador binario (nodo interno). */
export type NodeInfo = number | Operator;

/**
 * Nodo del Árbol Binario de Expresión.
 *
 * Estructura clásica de árbol binario:
 *  - `info`:       dato almacenado (número en las hojas, operador en nodos internos).
 *  - `izq`:        subárbol izquierdo (operando izquierdo).
 *  - `der`:        subárbol derecho (operando derecho).
 *  - `tokenIndex`: posición (base 0) del token original que generó este nodo;
 *                  permite enlazar la vista del Analizador con el Árbol en O(1)
 *                  sin duplicar datos ni romper la pureza del árbol.
 */
export class TreeNode implements INode<NodeInfo> {
  /** Identificador estable para enlazar el nodo con su representación visual. */
  readonly id: string;
  readonly info: NodeInfo;
  readonly izq: TreeNode | null;
  readonly der: TreeNode | null;
  /**
   * `true` cuando el nodo no apareció literalmente en la entrada (p. ej. un
   * signo unario negativo representado como (-1) * subexpresión si se habilita).
   */
  readonly synthetic: boolean;
  /** Índice base 0 del token en `tokens[]` que originó este nodo, o `null` si es sintético. */
  readonly tokenIndex: number | null;

  constructor(
    id: string,
    info: NodeInfo,
    izq: TreeNode | null = null,
    der: TreeNode | null = null,
    synthetic = false,
    tokenIndex: number | null = null,
  ) {
    this.id = id;
    this.info = info;
    this.izq = izq;
    this.der = der;
    this.synthetic = synthetic;
    this.tokenIndex = tokenIndex;
  }

  /** Devuelve `true` si el nodo contiene un operador binario (+, -, *, /, ^, %). */
  isOperator(): boolean {
    return typeof this.info === 'string';
  }

  /** Devuelve `true` si el nodo es hoja (sin hijos), lo cual corresponde a un operando numérico. */
  isLeaf(): boolean {
    return this.izq === null && this.der === null;
  }
}
