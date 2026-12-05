import type { TreeNode } from './Node';
import { isOperatorSymbol, OPERATOR_TABLE } from './operators';

/**
 * Recorridos recursivos clásicos de un árbol binario.
 * Cada función visita el nodo en un momento distinto respecto a sus hijos.
 */

/** PREORDEN: Raíz → Izquierdo → Derecho. Produce la notación prefija. */
export function preorden(nodo: TreeNode | null, visita: TreeNode[] = []): TreeNode[] {
  if (nodo === null) return visita;
  visita.push(nodo);
  preorden(nodo.izq, visita);
  preorden(nodo.der, visita);
  return visita;
}

/** INORDEN: Izquierdo → Raíz → Derecho. Produce la notación infija. */
export function inorden(nodo: TreeNode | null, visita: TreeNode[] = []): TreeNode[] {
  if (nodo === null) return visita;
  inorden(nodo.izq, visita);
  visita.push(nodo);
  inorden(nodo.der, visita);
  return visita;
}

/** POSORDEN: Izquierdo → Derecho → Raíz. Produce la notación posfija (RPN). */
export function posorden(nodo: TreeNode | null, visita: TreeNode[] = []): TreeNode[] {
  if (nodo === null) return visita;
  posorden(nodo.izq, visita);
  posorden(nodo.der, visita);
  visita.push(nodo);
  return visita;
}

/**
 * Inorden con la agrupación mínima necesaria según precedencia y asociatividad.
 * Ejemplo oficial (Sección 6.1): para `(5 + 3) ^ 2 % 10` devuelve `(5 + 3) ^ 2 % 10`.
 */
export function inordenConAgrupacion(nodo: TreeNode | null, format: (n: TreeNode) => string): string {
  if (nodo === null) return '';
  if (nodo.isLeaf()) {
    const texto = format(nodo);
    return typeof nodo.info === 'number' && nodo.info < 0 ? `(${texto})` : texto;
  }

  const parentOp =
    typeof nodo.info === 'string' && isOperatorSymbol(nodo.info) ? OPERATOR_TABLE[nodo.info] : null;

  const formatChild = (child: TreeNode | null, side: 'left' | 'right'): string => {
    if (child === null) return '';
    const inner = inordenConAgrupacion(child, format);
    if (!parentOp || child.isLeaf() || typeof child.info !== 'string' || !isOperatorSymbol(child.info)) {
      return inner;
    }
    const childOp = OPERATOR_TABLE[child.info];
    const needsParens =
      childOp.precedence < parentOp.precedence ||
      (childOp.precedence === parentOp.precedence &&
        ((side === 'right' &&
          parentOp.associativity === 'left' &&
          (parentOp.symbol === '-' || parentOp.symbol === '/' || parentOp.symbol === '%')) ||
          (side === 'left' && parentOp.associativity === 'right')));
    return needsParens ? `(${inner})` : inner;
  };

  return `${formatChild(nodo.izq, 'left')} ${format(nodo)} ${formatChild(nodo.der, 'right')}`;
}

/** Inorden totalmente parentizado: hace explícita cada subexpresión del árbol. */
export function inordenParentizado(nodo: TreeNode | null, format: (n: TreeNode) => string): string {
  if (nodo === null) return '';
  if (nodo.isLeaf()) {
    const texto = format(nodo);
    return typeof nodo.info === 'number' && nodo.info < 0 ? `(${texto})` : texto;
  }
  return `(${inordenParentizado(nodo.izq, format)} ${format(nodo)} ${inordenParentizado(nodo.der, format)})`;
}

/** Altura del árbol (número de niveles). */
export function altura(nodo: TreeNode | null): number {
  if (nodo === null) return 0;
  return 1 + Math.max(altura(nodo.izq), altura(nodo.der));
}
