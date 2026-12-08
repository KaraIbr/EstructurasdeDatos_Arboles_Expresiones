import { motion } from 'framer-motion';
import { GitBranch, ScanSearch } from 'lucide-react';
import type { WorkspaceTab } from '../hooks/useExpressionEvaluator';
import { Tooltip } from './Tooltip';

interface WorkspaceTabsProps {
  activeTab: WorkspaceTab;
  tokenCount: number;
  hasAnalyzerError: boolean;
  isEvaluatingOrTraversing: boolean;
  onSelect: (tab: WorkspaceTab) => void;
}

/**
 * Barra de pestañas fija (`sticky top-0`) con estilo nórdico que divide el panel derecho en:
 *  1. `Analizador`: Fase 1 (Análisis Léxico) y Fase 2 (Análisis Sintáctico).
 *  2. `Recorridos y Pila`: Fase 3 (Preorden, Inorden, Posorden y Pila LIFO).
 *
 * Debajo de estas pestañas permanecen siempre fijos Resultado, Modo Tutor e Historial.
 */
export function WorkspaceTabs({
  activeTab,
  tokenCount,
  hasAnalyzerError,
  isEvaluatingOrTraversing,
  onSelect,
}: WorkspaceTabsProps) {
  return (
    <div
      role="tablist"
      aria-label="Secciones de revisión del analizador"
      className="sticky top-0 z-20 flex items-center gap-1 border-b border-hairline bg-bone/95 px-6 pt-2 backdrop-blur-[2px]"
    >
      <Tooltip content="Inspecciona el análisis léxico (tokens y clasificación) y las reglas del análisis sintáctico.">
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'analyzer'}
          onClick={() => onSelect('analyzer')}
          className={`relative inline-flex items-center gap-2 px-3 py-2 font-comfortaa text-[12px] font-bold transition-colors ${
            activeTab === 'analyzer' ? 'text-graphite' : 'text-mute hover:text-graphite-soft'
          }`}
        >
          <ScanSearch size={14} strokeWidth={1.7} aria-hidden />
          Analizador
          {hasAnalyzerError ? (
            <span className="rounded bg-terracotta-tint px-1.5 py-0.5 font-rubik text-[10px] font-medium text-terracotta">
              Error
            </span>
          ) : (
            <span className="tabular rounded bg-bone-deep px-1.5 py-0.5 font-rubik text-[10px] font-medium text-mute">
              {tokenCount}
            </span>
          )}
          {activeTab === 'analyzer' && (
            <motion.span
              layoutId="workspace-tab-indicator"
              transition={{ type: 'spring', stiffness: 460, damping: 36 }}
              className="absolute inset-x-0 -bottom-px h-0.5 bg-brand"
            />
          )}
        </button>
      </Tooltip>

      <Tooltip content="Visualiza los tres recorridos recursivos (Preorden, Inorden, Posorden) y la Pila LIFO paso a paso.">
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'traversals'}
          onClick={() => onSelect('traversals')}
          className={`relative inline-flex items-center gap-2 px-3 py-2 font-comfortaa text-[12px] font-bold transition-colors ${
            activeTab === 'traversals' ? 'text-graphite' : 'text-mute hover:text-graphite-soft'
          }`}
        >
          <GitBranch size={14} strokeWidth={1.7} aria-hidden />
          Recorridos y Pila
          {isEvaluatingOrTraversing && (
            <span
              className="size-2 rounded-full bg-brand"
              aria-label="Evaluación o recorrido en curso"
            />
          )}
          {activeTab === 'traversals' && (
            <motion.span
              layoutId="workspace-tab-indicator"
              transition={{ type: 'spring', stiffness: 460, damping: 36 }}
              className="absolute inset-x-0 -bottom-px h-0.5 bg-brand"
            />
          )}
        </button>
      </Tooltip>
    </div>
  );
}
