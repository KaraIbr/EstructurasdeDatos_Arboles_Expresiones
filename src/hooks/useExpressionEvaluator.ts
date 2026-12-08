import { useEffect, useMemo, useReducer } from 'react';
import {
  ExpressionTree,
  createHistoryRecord,
  evaluateNotations,
  evaluatePostorder,
  resolveEvaluationValidation,
  type EvaluationStep,
  type EvaluationTrace,
  type ExpressionErrorCode,
  type HistoryRecord,
  type LexicalBreakdown,
  type NotationValues,
  type StackEntry,
  type SyntaxBreakdown,
  type Token,
  type TreeNode,
  type ValidationPhase,
  type ValidationReport,
} from '../core';
import { loadStoredHistory, saveStoredHistory } from '../lib/browserStorage';

export type Speed = 'lenta' | 'normal' | 'rapida';
export type TraversalKind = 'preorden' | 'inorden' | 'posorden';
/** Pestañas principales del panel derecho: Analizador (Fases 1–2) y Recorridos (Fase 3 + Pila). */
export type WorkspaceTab = 'analyzer' | 'traversals';

export const SPEED_MS: Record<Speed, number> = { lenta: 1700, normal: 1000, rapida: 450 };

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
  readonly lexical: LexicalBreakdown;
  readonly syntax: SyntaxBreakdown;
  readonly validation: ValidationReport;
  readonly tree: ExpressionTree | null;
  readonly traversals: Traversals | null;
  readonly trace: EvaluationTrace | null;
  /** -1 = evaluación preparada, ningún paso ejecutado aún. */
  readonly stepIndex: number;
  readonly isPlaying: boolean;
  readonly speed: Speed;
  readonly parseError: UiError | null;
  /** Animación interactiva de cualquiera de los 3 recorridos sobre el árbol. */
  readonly traversalRun: TraversalRun | null;
  /** Historial acumulado de evaluaciones (entradas y salidas). */
  readonly historyLog: readonly HistoryRecord[];
  /** Pestaña activa del panel derecho ('analyzer' | 'traversals'). */
  readonly activeTab: WorkspaceTab;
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
  | { type: 'SET_TAB'; tab: WorkspaceTab }
  | { type: 'CLEAR' }
  | { type: 'CLEAR_HISTORY' };

const EMPTY_VALIDATION: ValidationReport = {
  lexical: { status: 'pending', detail: 'Esperando expresión.' },
  syntax: { status: 'pending', detail: 'Esperando análisis léxico.' },
  evaluation: { status: 'pending', detail: 'Esperando árbol válido.' },
};

const EMPTY_LEXICAL: LexicalBreakdown = {
  scannedTokens: [],
  counts: { total: 0, numbers: 0, operators: 0, parentheses: 0 },
  errorItem: null,
};

const EMPTY_SYNTAX: SyntaxBreakdown = {
  checks: [],
  parenPairs: [],
  maxParenDepth: 0,
  rootSummary: null,
};

const initialState: EvaluatorState = {
  input: '(5 + 3) ^ 2 % 10',
  analyzedInput: '',
  tokens: [],
  lexical: EMPTY_LEXICAL,
  syntax: EMPTY_SYNTAX,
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
  activeTab: 'analyzer',
};

/**
 * Ejecuta las fases 1 (léxico) y 2 (sintáctico) llamando al núcleo `ExpressionTree.analyze`.
 * Si detecta un error léxico o sintáctico, enfoca automáticamente la pestaña `Analizador`
 * para mostrar de inmediato qué falló y por qué.
 */
function build(state: EvaluatorState, input: string): EvaluatorState {
  const analysis = ExpressionTree.analyze(input);
  const base = {
    ...state,
    input,
    analyzedInput: input,
    tokens: analysis.tokens,
    lexical: analysis.lexical,
    syntax: analysis.syntax,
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
      activeTab: 'analyzer',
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
        activeTab: 'traversals',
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
        // Al iniciar evaluación con pila, mostrar la pestaña Recorridos (Posorden + Pila LIFO)
        activeTab: 'traversals',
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

    case 'SET_TAB':
      return { ...state, activeTab: action.tab };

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
  /** Mapa O(1) de índice de token → id de nodo del árbol para resaltado cruzado. */
  readonly tokenToNodeId: ReadonlyMap<number, string>;
}

export function useExpressionEvaluator() {
  const [state, dispatch] = useReducer(evaluatorReducer, initialState, (s) => ({
    ...build(s, s.input),
    historyLog: loadStoredHistory(),
  }));

  useEffect(() => {
    saveStoredHistory(state.historyLog);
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

    // Construir mapa tokenIndex → nodeId en una sola pasada sobre los nodos del árbol
    const tokenToNodeId = new Map<number, string>();
    if (state.traversals) {
      for (const node of state.traversals.preorden) {
        if (node.tokenIndex !== null) tokenToNodeId.set(node.tokenIndex, node.id);
      }
    }

    const finished = steps.length > 0 && state.stepIndex === steps.length - 1;

    // Estado de la Fase 3 calculado en `src/core/analysisDiagnostics.ts`
    const validation: ValidationReport = {
      ...state.validation,
      evaluation: resolveEvaluationValidation(
        state.validation.evaluation,
        state.tree !== null,
        state.trace,
        state.stepIndex,
      ),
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
        tokenToNodeId,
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
      tokenToNodeId,
    };
  }, [state.trace, state.stepIndex, state.validation, state.tree, state.traversalRun, state.traversals]);

  return { state, view, dispatch };
}
