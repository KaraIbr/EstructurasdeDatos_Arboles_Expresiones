import { Play } from 'lucide-react';
import type { Dispatch } from 'react';
import {
  ERROR_LABELS,
  formatInfo,
  formatNumber,
  type NotationValue,
  type TreeNode,
} from '../core';
import type {
  EvaluatorAction,
  TraversalKind,
  TraversalRun,
  Traversals,
} from '../hooks/useExpressionEvaluator';
import { Section } from './Section';
import { Tooltip } from './Tooltip';

interface TraversalsBlockProps {
  traversals: Traversals | null;
  activeNodeId: string | null;
  activeTraversal: TraversalKind;
  visitedIds: ReadonlySet<string>;
  traversalRun: TraversalRun | null;
  /** Al terminar la evaluación se muestra, en tono tenue, el valor de cada recorrido. */
  showValues: boolean;
  dispatch: Dispatch<EvaluatorAction>;
}

const ROWS: {
  key: TraversalKind;
  title: string;
  notation: string;
  rule: string;
  hint: string;
}[] = [
  {
    key: 'preorden',
    title: 'Preorden',
    notation: 'Prefija',
    rule: 'Raíz · Izq · Der',
    hint: 'Ejecuta y resalta en el árbol el recorrido recursivo en Preorden (Raíz → Izquierdo → Derecho).',
  },
  {
    key: 'inorden',
    title: 'Inorden',
    notation: 'Infija',
    rule: 'Izq · Raíz · Der',
    hint: 'Ejecuta y resalta en el árbol el recorrido recursivo en Inorden (Izquierdo → Raíz → Derecho).',
  },
  {
    key: 'posorden',
    title: 'Posorden',
    notation: 'Posfija · entrada de la pila',
    rule: 'Izq · Der · Raíz',
    hint: 'Ejecuta y resalta en el árbol el recorrido recursivo en Posorden (Izquierdo → Derecho → Raíz).',
  },
];

export function TraversalsBlock({
  traversals,
  activeNodeId,
  activeTraversal,
  visitedIds,
  traversalRun,
  showValues,
  dispatch,
}: TraversalsBlockProps) {
  return (
    <Section
      label="A"
      title="Recorridos recursivos"
      aside={
        traversalRun && traversals ? (
          <span className="tabular font-rubik text-[11px] font-medium text-brand">
            {traversalRun.kind} · {traversalRun.index + 1}/{traversals[traversalRun.kind].length}
          </span>
        ) : undefined
      }
    >
      {traversals ? (
        <dl className="space-y-3">
          {ROWS.map(({ key, title, notation, rule, hint }) => {
            const isTracked = key === activeTraversal;
            const isRunningThis = traversalRun?.kind === key;
            return (
              <div key={key}>
                <dt className="mb-1 flex flex-wrap items-center justify-between gap-1.5">
                  <span className="font-comfortaa text-[12px] font-semibold text-graphite">
                    {title}{' '}
                    <span className="font-rubik text-[11px] font-normal text-mute">
                      ({notation})
                    </span>
                  </span>
                  <div className="flex items-center gap-2">
                    <span className="font-rubik text-[11px] text-mute">{rule}</span>
                    <Tooltip content={hint}>
                      <button
                        type="button"
                        onClick={() => dispatch({ type: 'RUN_TRAVERSAL', kind: key })}
                        className={`inline-flex items-center gap-1 rounded border px-2 py-0.5 font-comfortaa text-[10px] font-semibold transition-colors ${
                          isRunningThis
                            ? 'border-brand bg-brand text-bone'
                            : 'border-hairline-strong text-graphite-soft hover:border-graphite hover:text-graphite'
                        }`}
                      >
                        <Play size={10} strokeWidth={2} />
                        Ejecutar
                      </button>
                    </Tooltip>
                  </div>
                </dt>
                <dd className="flex flex-wrap gap-1">
                  {traversals[key].map((node) => (
                    <TokenChip
                      key={node.id}
                      node={node}
                      tracked={isTracked}
                      active={isTracked && node.id === activeNodeId}
                      visited={isTracked && visitedIds.has(node.id)}
                    />
                  ))}
                </dd>
                {showValues && <ValueLine row={key} traversals={traversals} />}
              </div>
            );
          })}
          <div className="border-t border-hairline pt-2">
            <dt className="mb-1 font-rubik text-[11px] text-mute">
              Inorden con agrupación explícita
            </dt>
            <dd className="tabular font-rubik text-[13px] break-all text-graphite-soft">
              {traversals.parentizado}
            </dd>
          </div>
        </dl>
      ) : (
        <p className="text-[13px] text-mute">
          Los recorridos aparecerán al generar el árbol.
        </p>
      )}
    </Section>
  );
}

function TokenChip({
  node,
  tracked,
  active,
  visited,
}: {
  node: TreeNode;
  tracked: boolean;
  active: boolean;
  visited: boolean;
}) {
  const isOp = node.isOperator();
  let tone = isOp
    ? 'border-operator/50 text-operator'
    : 'border-hairline-strong text-graphite';
  if (tracked && visited) tone = 'border-graphite/60 bg-bone-deep text-graphite';
  if (active) tone = 'border-brand bg-brand text-bone';
  return (
    <span
      className={`tabular inline-grid min-w-7 place-items-center rounded border px-1.5 py-0.5 font-rubik text-[13px] transition-colors duration-300 ${tone}`}
    >
      {formatInfo(node.info, true)}
    </span>
  );
}

function show(v: NotationValue): string {
  return 'value' in v
    ? formatNumber(v.value).replace('-', '−')
    : `indefinido (${ERROR_LABELS[v.error.code].toLowerCase()})`;
}

const NOTES: Record<TraversalKind, string> = {
  preorden: 'leída de derecha a izquierda con una pila',
  inorden: 'con la agrupación del árbol',
  posorden: 'evaluada con la pila',
};

function ValueLine({
  row,
  traversals,
}: {
  row: TraversalKind;
  traversals: Traversals;
}) {
  const { valores } = traversals;
  const v =
    row === 'preorden'
      ? valores.prefija
      : row === 'inorden'
        ? valores.infija
        : valores.posfija;
  const sin = valores.infijaSinParentesis;
  const difiere =
    row === 'inorden' &&
    'value' in sin &&
    'value' in valores.infija &&
    sin.value !== valores.infija.value;
  return (
    <p className="tabular mt-1 font-rubik text-[12px] text-mute">
      = <span className="font-medium text-graphite-soft">{show(v)}</span> ·{' '}
      {NOTES[row]}
      {difiere && (
        <span className="block italic">
          leído sin paréntesis daría {show(sin)}: el inorden requiere paréntesis para preservar la agrupación
        </span>
      )}
    </p>
  );
}
