import { ExpressionError, toExpressionError } from './errors';
import type { ExpressionTree } from './ExpressionTree';
import { formatNumber } from './format';
import type { NodeInfo, TreeNode } from './Node';
import { OPERATOR_TABLE, type Operator } from './operators';
import { Stack } from './Stack';

/** Elemento almacenado en la pila: valor + nodo que lo originó (para la UI). */
export interface StackEntry {
  /** Clave estable (id del nodo productor). */
  readonly key: string;
  readonly value: number;
}

export type StepKind = 'PUSH_OPERAND' | 'APPLY_OPERATOR' | 'RESULT' | 'ERROR';

/** Fotografía de un paso de la evaluación en posorden. */
export interface EvaluationStep {
  readonly index: number;
  readonly kind: StepKind;
  readonly nodeId: string;
  readonly info: NodeInfo;
  /** Valores extraídos: primer POP = derecho, segundo POP = izquierdo. */
  readonly derecho?: number;
  readonly izquierdo?: number;
  readonly operator?: Operator;
  readonly result?: number;
  readonly stackBefore: readonly StackEntry[];
  readonly stackAfter: readonly StackEntry[];
  /** Estado explícito de la pila tras el paso (TOP e IsEmpty). */
  readonly topAfter: number | null;
  readonly isEmptyAfter: boolean;
  /** Registro de una línea, ej. "POP(2), POP(8) → 8 * 2 = 16 → PUSH(16)". */
  readonly log: string;
  /** Narración didáctica del paso para el Modo Tutor. */
  readonly narration: string;
  readonly error?: ExpressionError;
}

export interface EvaluationTrace {
  readonly postorder: readonly TreeNode[];
  readonly steps: readonly EvaluationStep[];
  readonly result: number | null;
  readonly error: ExpressionError | null;
}

/**
 * Aplica `izquierdo [operador] derecho` delegando a `OPERATOR_TABLE`
 * y valida que el resultado sea un número finito evaluable.
 */
export function applyOperator(izquierdo: number, operador: Operator, derecho: number): number {
  const resultado = OPERATOR_TABLE[operador].evaluate(izquierdo, derecho);
  if (!Number.isFinite(resultado)) {
    throw new ExpressionError(
      'NON_EVALUABLE_RESULT',
      `La operación ${formatNumber(izquierdo)} ${operador} ${formatNumber(derecho)} produce un resultado no evaluable (${Number.isNaN(resultado) ? 'indeterminado' : 'desbordamiento numérico'}).`,
    );
  }
  return resultado;
}

/**
 * Evalúa el árbol recorriéndolo en POSORDEN con una pila LIFO real:
 *  - Operando → PUSH(valor)
 *  - Operador → 1er POP() = derecho; 2do POP() = izquierdo;
 *               resultado = izquierdo [op] derecho; PUSH(resultado)
 *  - Fin      → verifica !IsEmpty() y tamaño == 1; TOP() entrega el resultado.
 *
 * Nunca lanza excepciones no controladas: todo error queda en la traza.
 */
export function evaluatePostorder(tree: ExpressionTree): EvaluationTrace {
  return evaluatePostorderNodes(tree.posorden(), tree.root);
}

/** Permite evaluar directamente una secuencia de nodos en posorden (útil para pruebas de pila insuficiente). */
export function evaluatePostorderNodes(postorder: readonly TreeNode[], rootFallback?: TreeNode): EvaluationTrace {
  const pila = new Stack<StackEntry>();
  const steps: EvaluationStep[] = [];

  try {
    for (const nodo of postorder) {
      const stackBefore = pila.toArray();

      if (typeof nodo.info === 'number') {
        pila.push({ key: nodo.id, value: nodo.info });
        const topVal = pila.top()?.value ?? null;
        steps.push({
          index: steps.length,
          kind: 'PUSH_OPERAND',
          nodeId: nodo.id,
          info: nodo.info,
          result: nodo.info,
          stackBefore,
          stackAfter: pila.toArray(),
          topAfter: topVal,
          isEmptyAfter: pila.isEmpty(),
          log: `Operando ${formatNumber(nodo.info)} → PUSH(${formatNumber(nodo.info)})`,
          narration:
            `Visitando operando (${formatNumber(nodo.info)}). ` +
            `Un operando no se calcula todavía: se apila con PUSH(${formatNumber(nodo.info)}). ` +
            `TOP = ${formatNumber(nodo.info)}, IsEmpty = false, tamaño = ${pila.size}.`,
        });
        continue;
      }

      const operador = nodo.info;
      if (pila.isEmpty() || pila.size < 2) {
        const error = new ExpressionError(
          'STACK_UNDERFLOW',
          `Pila insuficiente para el operador '${operador}': se requieren 2 operandos y solo hay ${pila.size}.`,
        );
        steps.push({
          index: steps.length,
          kind: 'ERROR',
          nodeId: nodo.id,
          info: operador,
          operator: operador,
          stackBefore,
          stackAfter: pila.toArray(),
          topAfter: pila.top()?.value ?? null,
          isEmptyAfter: pila.isEmpty(),
          log: `Operador '${operador}' → ERROR (pila insuficiente: ${pila.size} elemento${pila.size === 1 ? '' : 's'})`,
          narration:
            `Visitando operador (${operador}). Se necesitan 2 operandos en la pila, pero solo hay ${pila.size}. ` +
            `La evaluación se detiene de forma controlada.`,
          error,
        });
        throw error;
      }

      const derecho = pila.pop().value; // 1er POP → operando DERECHO
      const izquierdo = pila.pop().value; // 2do POP → operando IZQUIERDO
      const der = formatNumber(derecho);
      const izq = formatNumber(izquierdo);

      let resultado: number;
      try {
        resultado = applyOperator(izquierdo, operador, derecho);
      } catch (cause) {
        const error = toExpressionError(cause);
        steps.push({
          index: steps.length,
          kind: 'ERROR',
          nodeId: nodo.id,
          info: operador,
          operator: operador,
          derecho,
          izquierdo,
          stackBefore,
          stackAfter: pila.toArray(),
          topAfter: pila.top()?.value ?? null,
          isEmptyAfter: pila.isEmpty(),
          log: `POP(${der}), POP(${izq}) → ${izq} ${operador} ${der} → ERROR`,
          narration:
            `Visitando operador (${operador}). 1er POP Derecho (${der}), 2do POP Izquierdo (${izq}). ` +
            `${error.message} La evaluación se detiene sin hacer PUSH.`,
          error,
        });
        throw error;
      }

      pila.push({ key: nodo.id, value: resultado });
      const res = formatNumber(resultado);
      steps.push({
        index: steps.length,
        kind: 'APPLY_OPERATOR',
        nodeId: nodo.id,
        info: operador,
        operator: operador,
        derecho,
        izquierdo,
        result: resultado,
        stackBefore,
        stackAfter: pila.toArray(),
        topAfter: pila.top()?.value ?? null,
        isEmptyAfter: pila.isEmpty(),
        log: `POP(${der}), POP(${izq}) → ${izq} ${operador} ${der} = ${res} → PUSH(${res})`,
        narration:
          `Visitando operador (${operador}). 1er POP Derecho (${der}), 2do POP Izquierdo (${izq}). ` +
          `Se calcula ${izq} ${operador} ${der} = ${res}. PUSH(${res}) → TOP = ${res}.`,
      });
    }

    const tope = pila.top();
    if (pila.isEmpty() || tope === null || pila.size !== 1) {
      const error = new ExpressionError(
        'MALFORMED_TREE',
        `Al terminar el posorden la pila debe contener exactamente 1 elemento (contiene ${pila.size}).`,
      );
      const fallbackNode = rootFallback ?? postorder[postorder.length - 1];
      if (fallbackNode) {
        const snapshot = pila.toArray();
        steps.push({
          index: steps.length,
          kind: 'ERROR',
          nodeId: fallbackNode.id,
          info: fallbackNode.info,
          stackBefore: snapshot,
          stackAfter: snapshot,
          topAfter: tope?.value ?? null,
          isEmptyAfter: pila.isEmpty(),
          log: `Fin del posorden → ERROR (la pila contiene ${pila.size} elementos)`,
          narration: error.message,
          error,
        });
      }
      throw error;
    }

    const snapshot = pila.toArray();
    const targetNode = rootFallback ?? postorder[postorder.length - 1]!;
    steps.push({
      index: steps.length,
      kind: 'RESULT',
      nodeId: targetNode.id,
      info: targetNode.info,
      result: tope.value,
      stackBefore: snapshot,
      stackAfter: snapshot,
      topAfter: tope.value,
      isEmptyAfter: pila.isEmpty(),
      log: `Fin del posorden → TOP() = ${formatNumber(tope.value)} → Resultado`,
      narration:
        `Posorden terminado. IsEmpty() = false y la pila tiene 1 elemento: TOP() = ${formatNumber(tope.value)} ` +
        `es el resultado final.`,
    });

    return { postorder, steps, result: tope.value, error: null };
  } catch (cause) {
    return { postorder, steps, result: null, error: toExpressionError(cause) };
  }
}
