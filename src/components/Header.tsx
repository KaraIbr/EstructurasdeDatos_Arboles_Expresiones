import { Eraser, GitFork, Play } from 'lucide-react';
import type { Dispatch } from 'react';
import { EDGE_TEST_CASES, ERROR_LABELS, PROJECT_TEST_CASES, type TestCaseSpec } from '../core';
import type { EvaluatorAction, UiError } from '../hooks/useExpressionEvaluator';
import logo from '../logo.png';
import { Tooltip } from './Tooltip';

interface HeaderProps {
  input: string;
  parseError: UiError | null;
  dispatch: Dispatch<EvaluatorAction>;
}

const PHASE_BADGE: Record<UiError['phase'], string> = {
  LEXICAL: 'Léxico',
  SYNTAX: 'Sintáctico',
  EVALUATION: 'Evaluación',
};

export function Header({ input, parseError, dispatch }: HeaderProps) {
  return (
    <header className="border-b border-hairline px-6 pt-5 pb-4 lg:px-10">
      <div className="grid grid-cols-12 items-end gap-x-8 gap-y-4">
        {/* Título institucional */}
        <div className="col-span-12 lg:col-span-3">
          <div className="flex items-center gap-3">
            <img src={logo} alt="Global University" className="h-6 w-auto mix-blend-multiply opacity-90" />
            <span className="font-rubik text-[11px] tracking-[0.14em] whitespace-nowrap text-mute uppercase">
              Proyecto Final · FP34
            </span>
          </div>
          <h1 className="mt-1 font-comfortaa text-xl font-bold tracking-tight text-graphite">
            Árbol de Expresión <span className="font-normal text-mute">/</span> Pila
          </h1>
        </div>

        {/* Barra de captura */}
        <div className="col-span-12 lg:col-span-6">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              dispatch({ type: 'BUILD' });
            }}
          >
            <Tooltip
              className="w-full"
              content="Escribe una expresión con enteros/decimales, paréntesis () y operadores + − * / ^ %. Presiona Enter para generar el árbol."
            >
              <label className="w-full">
                <span className="sr-only">Expresión aritmética</span>
                <input
                  value={input}
                  onChange={(e) => dispatch({ type: 'SET_INPUT', input: e.target.value })}
                  spellCheck={false}
                  autoComplete="off"
                  placeholder="Ej. (5 + 3) ^ 2 % 10"
                  aria-invalid={parseError !== null}
                  className={`tabular w-full border-0 border-b bg-transparent pt-1 pb-2 font-rubik text-2xl tracking-wide text-graphite placeholder:text-mute/60 focus:outline-none ${
                    parseError ? 'border-terracotta' : 'border-graphite/40 focus:border-graphite'
                  }`}
                />
              </label>
            </Tooltip>
          </form>
        </div>

        {/* Controles primarios */}
        <div className="col-span-12 flex items-center gap-2 lg:col-span-3 lg:justify-end">
          <Tooltip content="Ejecuta análisis léxico y sintáctico básico y construye el Árbol Binario de Expresión.">
            <button
              type="button"
              onClick={() => dispatch({ type: 'BUILD' })}
              className="inline-flex items-center gap-2 whitespace-nowrap rounded-md border border-graphite/30 px-3.5 py-2 font-comfortaa text-[13px] font-semibold text-graphite transition-colors hover:border-graphite hover:bg-bone-deep"
            >
              <GitFork size={15} strokeWidth={1.6} className="rotate-180" />
              Generar Árbol
            </button>
          </Tooltip>
          <Tooltip content="Evalúa el árbol en Posorden con la Pila LIFO (1er POP derecho, 2do POP izquierdo) paso a paso.">
            <button
              type="button"
              onClick={() => dispatch({ type: 'EVALUATE' })}
              className="inline-flex items-center gap-2 rounded-md bg-brand px-4 py-2 font-comfortaa text-[13px] font-bold text-bone transition-colors hover:bg-brand-deep"
            >
              <Play size={14} strokeWidth={2} />
              Evaluar
            </button>
          </Tooltip>
          <Tooltip content="Limpia la expresión, el árbol, los recorridos y la pila para probar una nueva." placement="bottom-end">
            <button
              type="button"
              onClick={() => dispatch({ type: 'CLEAR' })}
              aria-label="Limpiar"
              className="inline-flex items-center gap-2 rounded-md px-3 py-2 font-comfortaa text-[13px] font-semibold text-mute transition-colors hover:bg-bone-deep hover:text-graphite"
            >
              <Eraser size={15} strokeWidth={1.6} />
              Limpiar
            </button>
          </Tooltip>
        </div>

        {/* Mensaje de error y catálogo de casos de prueba CP01–CP14 + casos borde */}
        <div className="col-span-12 space-y-2 lg:col-span-9 lg:col-start-4">
          {parseError && <ErrorLine input={input} error={parseError} />}
          <CaseRow label="CP01–CP14" cases={PROJECT_TEST_CASES} input={input} dispatch={dispatch} />
          <CaseRow label="Casos borde" cases={EDGE_TEST_CASES} input={input} dispatch={dispatch} />
        </div>
      </div>
    </header>
  );
}

function CaseRow({
  label,
  cases,
  input,
  dispatch,
}: {
  label: string;
  cases: readonly TestCaseSpec[];
  input: string;
  dispatch: Dispatch<EvaluatorAction>;
}) {
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <span className="mr-1 w-[5.5rem] whitespace-nowrap font-comfortaa text-[11px] font-semibold text-mute">
        {label}
      </span>
      {cases.map((c) => {
        const display = c.expr === '' ? '(vacía)' : c.expr;
        const selected = c.expr === input;
        return (
          <Tooltip key={c.id} content={`${c.id}: ${c.hint}. Clic para cargar.`}>
            <button
              type="button"
              onClick={() => dispatch({ type: 'LOAD_EXAMPLE', input: c.expr })}
              className={`tabular rounded border px-2 py-0.5 font-rubik text-[11px] transition-colors ${
                selected
                  ? 'border-graphite bg-graphite text-bone'
                  : c.category === 'error'
                    ? 'border-terracotta/35 text-terracotta hover:border-terracotta hover:bg-terracotta-tint/50'
                    : 'border-hairline-strong text-graphite-soft hover:border-graphite hover:text-graphite'
              }`}
            >
              <span className="mr-1 opacity-60">{c.id}</span>
              {display}
            </button>
          </Tooltip>
        );
      })}
    </div>
  );
}

function ErrorLine({ input, error }: { input: string; error: UiError }) {
  return (
    <div role="alert" className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1 text-[13px]">
      <span className="rounded bg-terracotta-tint px-2 py-0.5 font-comfortaa text-[11px] font-bold text-terracotta">
        {PHASE_BADGE[error.phase]} · {ERROR_LABELS[error.code]}
      </span>
      <span className="text-terracotta">{error.message}</span>
      {error.position !== null && input.length > 0 && (
        <code className="tabular basis-full font-rubik text-[13px] text-graphite-soft">
          {input.slice(0, error.position)}
          <mark className="rounded-sm bg-terracotta px-0.5 text-bone">{input.charAt(error.position) || ' '}</mark>
          {input.slice(error.position + 1)}
        </code>
      )}
    </div>
  );
}
