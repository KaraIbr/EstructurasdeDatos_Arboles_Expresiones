import { ChevronDown, ChevronUp, Eraser, GitFork, Play, Scale } from 'lucide-react';
import { useState, type Dispatch } from 'react';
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

/**
 * Encabezado institucional del Proyecto Final (FP34):
 * muestra datos académicos, licenciamiento, barra de entrada de expresión,
 * controles primarios y botones rápidos para los casos de prueba.
 */
export function Header({ input, parseError, dispatch }: HeaderProps) {
  // Permite plegar los botones rápidos de casos de prueba para ganar espacio vertical durante la demo
  const [showCases, setShowCases] = useState(true);
  const totalCases = PROJECT_TEST_CASES.length + EDGE_TEST_CASES.length;

  return (
    <header className="border-b border-hairline px-6 pt-4 pb-3.5 lg:px-8">
      <div className="grid grid-cols-12 items-end gap-x-6 gap-y-3">
        {/* Identidad institucional del Proyecto Final */}
        <div className="col-span-12 lg:col-span-5">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
            <img src={logo} alt="Global University" className="h-5 w-auto mix-blend-multiply opacity-90" />
            <span className="font-rubik text-[10px] tracking-[0.12em] text-mute uppercase">
              Proyecto Final · FP34 · Facultad de Ingeniería
            </span>
          </div>
          <h1 className="mt-1 font-comfortaa text-lg font-bold tracking-tight text-graphite sm:text-xl">
            Analizador de Operaciones Aritméticas
          </h1>
          <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1 font-rubik text-[11px] text-graphite-soft">
            <span>Karina Patricia Ibarra Morales</span>
            <span className="text-mute" aria-hidden>·</span>
            <span>Dra. Blanca Guadalupe Estrada Rentería</span>
            <Tooltip
              placement="bottom"
              content="Licencia Educativa No Comercial: uso libre para estudio, docencia y evaluación académica sin fines de lucro, con atribución de autoría y sin garantía (ver archivo LICENSE)."
            >
              <span
                tabIndex={0}
                className="inline-flex cursor-help items-center gap-1 rounded border border-hairline-strong bg-bone-deep/70 px-1.5 py-0.5 text-[10px] font-medium text-mute transition-colors hover:border-graphite/40 hover:text-graphite"
              >
                <Scale size={11} strokeWidth={1.7} aria-hidden />
                Licencia Educativa No Comercial
              </span>
            </Tooltip>
          </div>
        </div>

        {/* Barra de captura de expresión */}
        <div className="col-span-12 lg:col-span-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              dispatch({ type: 'BUILD' });
            }}
          >
            <Tooltip
              className="w-full"
              content="Escribe una expresión con enteros/decimales, paréntesis () y operadores + − * / ^ %. Presiona Enter para analizar y generar el árbol."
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
                  className={`tabular w-full border-0 border-b bg-transparent pt-1 pb-1.5 font-rubik text-xl tracking-wide text-graphite placeholder:text-mute/60 focus:outline-none sm:text-2xl ${
                    parseError ? 'border-terracotta' : 'border-graphite/40 focus:border-graphite'
                  }`}
                />
              </label>
            </Tooltip>
          </form>
        </div>

        {/* Controles primarios */}
        <div className="col-span-12 flex flex-wrap items-center gap-2 lg:col-span-3 lg:justify-end">
          <Tooltip content="Ejecuta análisis léxico y sintáctico básico y construye el Árbol Binario de Expresión.">
            <button
              type="button"
              onClick={() => dispatch({ type: 'BUILD' })}
              className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-md border border-graphite/30 px-3 py-2 font-comfortaa text-[12px] font-semibold text-graphite transition-colors hover:border-graphite hover:bg-bone-deep"
            >
              <GitFork size={14} strokeWidth={1.6} className="rotate-180" />
              Generar Árbol
            </button>
          </Tooltip>
          <Tooltip content="Evalúa el árbol en Posorden con la Pila LIFO (1er POP derecho, 2do POP izquierdo) paso a paso.">
            <button
              type="button"
              onClick={() => dispatch({ type: 'EVALUATE' })}
              className="inline-flex items-center gap-1.5 rounded-md bg-brand px-3.5 py-2 font-comfortaa text-[12px] font-bold text-bone transition-colors hover:bg-brand-deep"
            >
              <Play size={13} strokeWidth={2} />
              Evaluar
            </button>
          </Tooltip>
          <Tooltip content="Limpia la expresión, el árbol, los recorridos y la pila para probar una nueva." placement="bottom-end">
            <button
              type="button"
              onClick={() => dispatch({ type: 'CLEAR' })}
              aria-label="Limpiar"
              className="inline-flex items-center gap-1.5 rounded-md px-2.5 py-2 font-comfortaa text-[12px] font-semibold text-mute transition-colors hover:bg-bone-deep hover:text-graphite"
            >
              <Eraser size={14} strokeWidth={1.6} />
              Limpiar
            </button>
          </Tooltip>
        </div>

        {/* Alerta de error y secciones plegables de casos de prueba */}
        <div className="col-span-12 space-y-1.5 border-t border-hairline pt-2">
          {parseError && <ErrorLine input={input} error={parseError} />}
          <div className="flex items-start justify-between gap-3">
            {showCases ? (
              <div className="min-w-0 flex-1 space-y-1.5">
                <CaseRow label="Casos de prueba analizador" cases={PROJECT_TEST_CASES} input={input} dispatch={dispatch} />
                <CaseRow label="Casos prueba borde" cases={EDGE_TEST_CASES} input={input} dispatch={dispatch} />
              </div>
            ) : (
              <span className="py-0.5 font-rubik text-[11px] text-mute">
                Catálogo oculto ({totalCases} casos rápidos disponibles: CP01–CP14 y B01–B05)
              </span>
            )}
            <Tooltip
              placement="bottom-end"
              content={showCases ? 'Oculta los casos de prueba para dar más espacio vertical al árbol y al analizador.' : 'Muestra los casos de prueba analizador y borde.'}
            >
              <button
                type="button"
                aria-expanded={showCases}
                onClick={() => setShowCases((prev) => !prev)}
                className="inline-flex shrink-0 items-center gap-1 rounded border border-hairline-strong px-2 py-0.5 font-comfortaa text-[10px] font-semibold text-mute transition-colors hover:border-graphite hover:text-graphite"
              >
                {showCases ? <ChevronUp size={12} strokeWidth={1.8} /> : <ChevronDown size={12} strokeWidth={1.8} />}
                {showCases ? 'Ocultar casos' : 'Mostrar casos'}
              </button>
            </Tooltip>
          </div>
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
      <span className="mr-1 min-w-[10.5rem] whitespace-nowrap font-comfortaa text-[11px] font-semibold text-mute">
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
    <div role="alert" className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1 pb-1 text-[13px]">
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
