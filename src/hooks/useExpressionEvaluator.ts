import { useEffect, useMemo, useReducer } from 'react';
import {
  ERROR_LABELS,
  ExpressionTree,
  createHistoryRecord,
  evaluateNotations,
  evaluatePostorder,
  formatNumber,
  type EvaluationStep,
  type EvaluationTrace,
  type ExpressionErrorCode,
  type HistoryRecord,
  type NotationValues,
  type StackEntry,
  type Token,
  type TreeNode,
  type ValidationPhase,
  type ValidationReport,
} from '../core';

export type Speed = 'lenta' | 'normal' | 'rapida';
export type TraversalKind = 'preorden' | 'inorden' | 'posorden';

export const SPEED_MS: Record<Speed, number> = { lenta: 1700, normal: 1000, rapida: 450 };

const STORAGE_KEY = 'gu_estructuras_historial_fp34_v1';

function loadStoredHistory(): HistoryRecord[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as HistoryRecord[]) : [];
  } catch {
    return [];
  }
}

export interface UiError {
  readonly code: ExpressionErrorCode;
  readonly phase: ValidationPhase;
  readonly message: string;
  readonly position: number | null;
}

export interface Traversals {
  readonly preorden: TreeNode[];
  readonly inorden: TreeNode[];
  readonly posorden: TreeNode[];
  readonly parentizado: string;
  /** Valor que produce cada recorrido leído como notación. */
  readonly valores: NotationValues;
}

export interface TraversalRun {
  readonly kind: TraversalKind;
  readonly index: number;
  readonly isPlaying: boolean;
}

export interface EvaluatorState {
  readonly input: string;
  readonly analyzedInput: string;
  readonly tokens: readonly Token[];
  readonly validation: ValidationReport;
  readonly tree: ExpressionTree | null;
  readonly traversals: Traversals | null;
  readonly trace: EvaluationTrace | null;
  /** -1 = evaluación preparada, ningún paso ejecutado. */
  readonly stepIndex: number;
  readonly isPlaying: boolean;
  readonly speed: Speed;
  readonly parseError: UiError | null;
  /** Animación interactiva de cualquiera de los 3 recorridos sobre el árbol. */
  readonly traversalRun: TraversalRun | null;
  /** Historial acumulado de evaluaciones (entradas y salidas). */
  readonly historyLog: readonly HistoryRecord[];
}

export type EvaluatorAction =
  | { type: 'SET_INPUT'; input: string }
  | { type: 'BUILD' }
  | { type: 'EVALUATE' }
  | { type: 'LOAD_EXAMPLE'; input: string }
  | { type: 'RUN_TRAVERSAL'; kind: TraversalKind }
  | { type: 'TRAVERSAL_TICK' }
  | { type: 'STOP_TRAVERSAL' }
  | { type: 'STEP_FORWARD' }
  | { type: 'STEP_BACKWARD' }
  | { type: 'GO_TO_END' }
  | { type: 'RESTART' }
  | { type: 'TOGGLE_PLAY' }
  | { type: 'SET_SPEED'; speed: Speed }
  | { type: 'CLEAR' }
  | { type: 'CLEAR_HISTORY' };

const EMPTY_VALIDATION: ValidationReport = {
  lexical: { status: 'pending', detail: 'Esperando expresión.' },
  syntax: { status: 'pending', detail: 'Esperando análisis léxico.' },
  evaluation: { status: 'pending', detail: 'Esperando árbol válido.' },
};

const initialState: EvaluatorState = {
  input: '(5 + 3) ^ 2 % 10',
  analyzedInput: '',
  tokens: [],
  validation: EMPTY_VALIDATION,
  tree: null,
  traversals: null,
  trace: null,
  stepIndex: -1,
  isPlaying: false,
  speed: 'normal',
  parseError: null,
  traversalRun: null,
  historyLog: [],
};

/** Ejecuta análisis léxico y sintáctico interceptando cualquier error del núcleo. */
function build(state: EvaluatorState, input: string): EvaluatorState {
  const analysis = ExpressionTree.analyze(input);
  const base = {
    ...state,
    input,
    analyzedInput: input,
    tokens: analysis.tokens,
    validation: analysis.validation,
    trace: null,
    stepIndex: -1,
    isPlaying: false,
    traversalRun: null,
  };

  if (!analysis.tree) {
    const err = analysis.error!;
    return {
      ...base,
      tree: null,
      traversals: null,
      parseError: { code: err.code, phase: err.phase, message: err.message, position: err.position },
    };
  }

  return {
    ...base,
    tree: analysis.tree,
    parseError: null,
    traversals: {
      preorden: analysis.tree.preorden(),
      inorden: analysis.tree.inorden(),
      posorden: analysis.tree.posorden(),
      parentizado: analysis.tree.inordenConAgrupacion(),
      valores: evaluateNotations(analysis.tree),
    },
  };
}

function lastIndex(state: EvaluatorState): number {
  return (state.trace?.steps.length ?? 0) - 1;
}

export function evaluatorReducer(state: EvaluatorState, action: EvaluatorAction): EvaluatorState {
  switch (action.type) {
    case 'SET_INPUT':
      return { ...state, input: action.input, parseError: null };

    case 'BUILD':
      return build(state, state.input);

    case 'LOAD_EXAMPLE':
      return build(state, action.input);

    case 'RUN_TRAVERSAL': {
      const built = state.tree && state.tree.source === state.input ? state : build(state, state.input);
      if (!built.tree || !built.traversals) return built;
      return {
        ...built,
        isPlaying: false,
        traversalRun: { kind: action.kind, index: 0, isPlaying: true },
      };
    }

    case 'TRAVERSAL_TICK': {
      if (!state.traversalRun || !state.traversals) return state;
      const list = state.traversals[state.traversalRun.kind];
      const next = state.traversalRun.index + 1;
      if (next >= list.length) {
        return { ...state, traversalRun: { ...state.traversalRun, isPlaying: false } };
      }
      return { ...state, traversalRun: { ...state.traversalRun, index: next } };
    }

    case 'STOP_TRAVERSAL':
      return { ...state, traversalRun: null };

    case 'EVALUATE': {
      const built = state.tree && state.tree.source === state.input ? state : build(state, state.input);
      if (!built.tree) return built;
      const trace = evaluatePostorder(built.tree);
      const record = createHistoryRecord(built.tree, trace);
      return {
        ...built,
        trace,
        stepIndex: -1,
        isPlaying: true,
        traversalRun: null,
        historyLog: [record, ...built.historyLog],
      };
    }

    case 'STEP_FORWARD': {
      if (!state.trace) return state;
      const next = Math.min(state.stepIndex + 1, lastIndex(state));
      return {
        ...state,
        traversalRun: null,
        stepIndex: next,
        isPlaying: state.isPlaying && next < lastIndex(state),
      };
    }

    case 'STEP_BACKWARD':
      return state.trace
        ? { ...state, traversalRun: null, stepIndex: Math.max(-1, state.stepIndex - 1), isPlaying: false }
        : state;

    case 'GO_TO_END':
      return state.trace ? { ...state, traversalRun: null, stepIndex: lastIndex(state), isPlaying: false } : state;

    case 'RESTART':
      return state.trace ? { ...state, traversalRun: null, stepIndex: -1, isPlaying: false } : state;

    case 'TOGGLE_PLAY': {
      if (!state.trace) return state;
      const atEnd = state.stepIndex >= lastIndex(state);
      if (atEnd) return { ...state, traversalRun: null, stepIndex: -1, isPlaying: true };
      return { ...state, traversalRun: null, isPlaying: !state.isPlaying };
    }

    case 'SET_SPEED':
      return { ...state, speed: action.speed };

    case 'CLEAR':
      return { ...initialState, input: '', speed: state.speed, historyLog: state.historyLog };

    case 'CLEAR_HISTORY':
      return { ...state, historyLog: [] };
  }
}

export interface EvaluatorView {
  readonly currentStep: EvaluationStep | null;
  readonly stack: readonly StackEntry[];
  /** Nodos ya procesados por la evaluación (posorden) y su valor parcial. */
  readonly partials: ReadonlyMap<string, number>;
  readonly visitedIds: ReadonlySet<string>;
  /** Modo de resaltado activo: recorrido individual o evaluación en posorden. */
  readonly activeNodeId: string | null;
  readonly errorNodeId: string | null;
  readonly activeTraversal: TraversalKind;
  readonly traversalVisitedIds: ReadonlySet<string>;
  readonly history: readonly EvaluationStep[];
  readonly totalSteps: number;
  readonly finished: boolean;
  readonly validation: ValidationReport;
}

export function useExpressionEvaluator() {
  const [state, dispatch] = useReducer(evaluatorReducer, initialState, (s) => ({
    ...build(s, s.input),
    historyLog: loadStoredHistory(),
  }));

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state.historyLog));
    } catch {
      // Ignorar si el navegador bloquea localStorage
    }
  }, [state.historyLog]);

  // Reproducción automática paso a paso de la evaluación con pila.
  useEffect(() => {
    if (!state.isPlaying || !state.trace) return;
    const timer = window.setTimeout(() => dispatch({ type: 'STEP_FORWARD' }), SPEED_MS[state.speed]);
    return () => window.clearTimeout(timer);
  }, [state.isPlaying, state.stepIndex, state.speed, state.trace]);

  // Reproducción paso a paso de un recorrido recursivo individual (Preorden/Inorden/Posorden).
  useEffect(() => {
    if (!state.traversalRun?.isPlaying) return;
    const delay = Math.max(320, Math.round(SPEED_MS[state.speed] * 0.65));
    const timer = window.setTimeout(() => dispatch({ type: 'TRAVERSAL_TICK' }), delay);
    return () => window.clearTimeout(timer);
  }, [state.traversalRun, state.speed]);

  const view = useMemo<EvaluatorView>(() => {
    const steps = state.trace?.steps ?? [];
    const history = steps.slice(0, state.stepIndex + 1);
    const currentStep = history[history.length - 1] ?? null;
    const partials = new Map<string, number>();
    const visitedIds = new Set<string>();
    for (const step of history) {
      visitedIds.add(step.nodeId);
      if (step.result !== undefined) partials.set(step.nodeId, step.result);
    }

    const finished = steps.length > 0 && state.stepIndex === steps.length - 1;

    // Estado dinámico de validación en la fase de evaluación
    let evaluationValidation = state.validation.evaluation;
    if (state.tree && state.trace) {
      if (currentStep?.kind === 'ERROR' && currentStep.error) {
        evaluationValidation = {
          status: 'error',
          detail: `${ERROR_LABELS[currentStep.error.code]}: ${currentStep.error.message}`,
        };
      } else if (finished && currentStep?.kind === 'RESULT' && currentStep.result !== undefined) {
        evaluationValidation = {
          status: 'valid',
          detail: `Evaluada correctamente con pila → resultado ${formatNumber(currentStep.result)}.`,
        };
      } else if (state.stepIndex >= 0) {
        evaluationValidation = {
          status: 'pending',
          detail: `En progreso: paso ${state.stepIndex + 1} de ${steps.length}.`,
        };
      }
    }

    const validation: ValidationReport = {
      ...state.validation,
      evaluation: evaluationValidation,
    };

    // Si hay un recorrido individual en ejecución, priorizar su resaltado visual en el árbol
    if (state.traversalRun && state.traversals) {
      const seq = state.traversals[state.traversalRun.kind];
      const upto = seq.slice(0, state.traversalRun.index + 1);
      const traversalVisitedIds = new Set(upto.map((n) => n.id));
      const activeNodeId = upto[upto.length - 1]?.id ?? null;
      return {
        currentStep,
        stack: currentStep?.stackAfter ?? [],
        partials,
        visitedIds: traversalVisitedIds,
        activeNodeId,
        errorNodeId: null,
        activeTraversal: state.traversalRun.kind,
        traversalVisitedIds,
        history,
        totalSteps: steps.length,
        finished,
        validation,
      };
    }

    const activeNodeId = currentStep && currentStep.kind !== 'ERROR' ? currentStep.nodeId : null;
    const errorNodeId = currentStep?.kind === 'ERROR' ? currentStep.nodeId : null;

    return {
      currentStep,
      stack: currentStep?.stackAfter ?? [],
      partials,
      visitedIds,
      activeNodeId,
      errorNodeId,
      activeTraversal: 'posorden',
      traversalVisitedIds: visitedIds,
      history,
      totalSteps: steps.length,
      finished,
      validation,
    };
  }, [state.trace, state.stepIndex, state.validation, state.tree, state.traversalRun, state.traversals]);

  return { state, view, dispatch };
}
