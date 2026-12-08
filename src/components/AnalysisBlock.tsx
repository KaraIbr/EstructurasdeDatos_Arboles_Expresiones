import {
  AlertCircle,
  CheckCircle2,
  ChevronDown,
  Clock,
  Info,
  LayoutGrid,
  MinusCircle,
  Pin,
  Table2,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import {
  describeToken,
  OPERATOR_TABLE,
  PRECEDENCE_SUMMARY,
  type CheckStatus,
  type LexicalBreakdown,
  type PhaseStatus,
  type SyntaxBreakdown,
  type SyntaxCheckItem,
  type Token,
  type ValidationReport,
} from '../core';
import { Section } from './Section';
import { Tooltip } from './Tooltip';

interface AnalysisBlockProps {
  expression: string;
  lexical: LexicalBreakdown;
  syntax: SyntaxBreakdown;
  validation: ValidationReport;
  /** Notifica al componente padre qué índice de token está inspeccionando el usuario (para resaltar el nodo en el árbol). */
  onInspectToken?: (tokenIndex: number | null) => void;
}

const STATUS_STYLE: Record<PhaseStatus, { label: string; tone: string }> = {
  valid: { label: 'Válido', tone: 'text-brand border-brand/40 bg-brand/10' },
  error: { label: 'Error', tone: 'text-terracotta border-terracotta/40 bg-terracotta-tint' },
  pending: { label: 'Pendiente', tone: 'text-graphite-soft border-hairline-strong bg-bone-deep' },
  skipped: { label: 'Detenido', tone: 'text-mute border-hairline bg-bone' },
};

const TOKEN_TONE: Record<Token['type'], string> = {
  NUMBER: 'border-hairline-strong bg-bone text-graphite',
  OPERATOR: 'border-operator/50 bg-operator-tint/60 text-operator',
  LPAREN: 'border-graphite/35 bg-bone-deep text-graphite-soft',
  RPAREN: 'border-graphite/35 bg-bone-deep text-graphite-soft',
};

function StatusIcon({ status }: { status: PhaseStatus }) {
  switch (status) {
    case 'valid':
      return <CheckCircle2 size={13} strokeWidth={1.8} className="shrink-0 text-brand" />;
    case 'error':
      return <AlertCircle size={13} strokeWidth={1.8} className="shrink-0 text-terracotta" />;
    case 'pending':
      return <Clock size={13} strokeWidth={1.8} className="shrink-0 text-graphite-soft" />;
    case 'skipped':
      return <MinusCircle size={13} strokeWidth={1.8} className="shrink-0 text-mute" />;
  }
}

function CheckIcon({ status }: { status: CheckStatus }) {
  switch (status) {
    case 'pass':
      return <CheckCircle2 size={14} strokeWidth={1.8} className="mt-0.5 shrink-0 text-brand" />;
    case 'fail':
      return <AlertCircle size={14} strokeWidth={1.8} className="mt-0.5 shrink-0 text-terracotta" />;
    case 'skipped':
      return <MinusCircle size={14} strokeWidth={1.8} className="mt-0.5 shrink-0 text-mute" />;
  }
}

/**
 * Panel principal de la pestaña "Analizador".
 *
 * Presenta las fases 1 (Léxico) y 2 (Sintáctico) con revelación progresiva:
 *  - Nivel 1 (vista limpia): expresión original, estado de fases, chips de tokens y checklist de 4 reglas.
 *  - Nivel 2 (hover / clic): micro-inspector que explica qué se detectó como qué y por qué,
 *    con resaltado cruzado en la expresión original y en el Árbol Binario de la izquierda.
 *  - Nivel 3 (toggle Chips / Tabla): tabla formal Posición · Columna · Lexema · Token · Regla.
 */
export function AnalysisBlock({
  expression,
  lexical,
  syntax,
  validation,
  onInspectToken,
}: AnalysisBlockProps) {
  const [viewMode, setViewMode] = useState<'chips' | 'table'>('chips');
  const [hoveredTokenIdx, setHoveredTokenIdx] = useState<number | null>(null);
  const [pinnedTokenIdx, setPinnedTokenIdx] = useState<number | null>(null);
  const [inspectingLexError, setInspectingLexError] = useState(false);
  const [hoveredCheckId, setHoveredCheckId] = useState<SyntaxCheckItem['id'] | null>(null);
  const [expandedCheckId, setExpandedCheckId] = useState<SyntaxCheckItem['id'] | null>(null);

  // Reiniciar selecciones cuando cambia la expresión analizada
  useEffect(() => {
    setHoveredTokenIdx(null);
    setPinnedTokenIdx(null);
    setInspectingLexError(false);
    setHoveredCheckId(null);
    setExpandedCheckId(null);
  }, [expression]);

  const scannedTokens = lexical.scannedTokens;
  const activeTokenIdx = hoveredTokenIdx ?? pinnedTokenIdx;
  const validActiveIdx =
    activeTokenIdx !== null && activeTokenIdx >= 0 && activeTokenIdx < scannedTokens.length
      ? activeTokenIdx
      : null;

  // Cálculo bajo demanda (optimización): solo se construye la explicación del token activo
  const activeTokenDesc = useMemo(() => {
    if (validActiveIdx === null) return null;
    const token = scannedTokens[validActiveIdx];
    return token ? { token, desc: describeToken(token, validActiveIdx, syntax.parenPairs) } : null;
  }, [validActiveIdx, scannedTokens, syntax.parenPairs]);

  // Sincronizar con el Árbol Binario de la izquierda al pasar el mouse o fijar un token/regla
  useEffect(() => {
    if (!onInspectToken) return;
    if (validActiveIdx !== null) {
      onInspectToken(validActiveIdx);
      return;
    }
    const activeCheck = syntax.checks.find((c) => c.id === (hoveredCheckId ?? expandedCheckId));
    if (activeCheck && activeCheck.relatedTokenIndices.length === 1) {
      onInspectToken(activeCheck.relatedTokenIndices[0] ?? null);
      return;
    }
    onInspectToken(null);
  }, [validActiveIdx, hoveredCheckId, expandedCheckId, syntax.checks, onInspectToken]);

  // Calcular qué posiciones de la expresión original deben resaltarse
  const highlightedRanges = useMemo(() => {
    const ranges: { start: number; end: number; tone: 'active' | 'pair' | 'error' }[] = [];

    if (inspectingLexError && lexical.errorItem) {
      ranges.push({
        start: lexical.errorItem.position,
        end: lexical.errorItem.position + Math.max(1, lexical.errorItem.lexeme.length),
        tone: 'error',
      });
      return ranges;
    }

    if (activeTokenDesc) {
      const { token, desc } = activeTokenDesc;
      ranges.push({
        start: token.position,
        end: token.position + token.lexeme.length,
        tone: 'active',
      });
      // Si es paréntesis con pareja, resaltar también su compañero y la agrupación
      if (desc.pairTokenIndex !== null) {
        const partner = scannedTokens[desc.pairTokenIndex];
        if (partner) {
          const minPos = Math.min(token.position, partner.position);
          const maxPos = Math.max(token.position + token.lexeme.length, partner.position + partner.lexeme.length);
          ranges.push({ start: minPos, end: maxPos, tone: 'pair' });
        }
      }
      return ranges;
    }

    // Si hay un check sintáctico enfocado con tokens relacionados, resaltarlos en la cadena
    const checkToHighlight = syntax.checks.find((c) => c.id === hoveredCheckId);
    if (checkToHighlight && checkToHighlight.relatedTokenIndices.length > 0) {
      for (const idx of checkToHighlight.relatedTokenIndices) {
        const tok = scannedTokens[idx];
        if (tok) {
          ranges.push({
            start: tok.position,
            end: tok.position + tok.lexeme.length,
            tone: checkToHighlight.status === 'fail' ? 'error' : 'active',
          });
        }
      }
      return ranges;
    }

    // Si hubo error léxico sin hover activo, mantener marcado el carácter inválido
    if (lexical.errorItem) {
      ranges.push({
        start: lexical.errorItem.position,
        end: lexical.errorItem.position + Math.max(1, lexical.errorItem.lexeme.length),
        tone: 'error',
      });
    }
    return ranges;
  }, [activeTokenDesc, inspectingLexError, lexical.errorItem, scannedTokens, syntax.checks, hoveredCheckId]);

  const phases = [
    { key: 'lexical', title: '1. Léxico', data: validation.lexical },
    { key: 'syntax', title: '2. Sintáctico', data: validation.syntax },
    { key: 'evaluation', title: '3. Evaluación', data: validation.evaluation },
  ] as const;

  const { counts } = lexical;
  const countsText =
    counts.total > 0
      ? `${counts.numbers} núm. · ${counts.operators} op. · ${counts.parentheses} parént.`
      : 'Sin tokens';

  // Nivel de precedencia (1..4) resaltado automáticamente al inspeccionar un paréntesis u operador (^, %, *, /, +, -)
  const activePrecedenceRank = useMemo<number | null>(() => {
    const tok = activeTokenDesc?.token;
    if (!tok) return null;
    if (tok.type === 'LPAREN' || tok.type === 'RPAREN') return 1;
    if (tok.type === 'OPERATOR' && tok.operator) {
      const prec = OPERATOR_TABLE[tok.operator].precedence;
      return 5 - prec; // 3 (^) → 2, 2 (* / %) → 3, 1 (+ -) → 4
    }
    return null;
  }, [activeTokenDesc]);

  return (
    <Section
      label="0"
      title="Análisis léxico y sintáctico"
      aside={
        <span className="tabular font-rubik text-[11px] text-mute">
          {countsText}
        </span>
      }
    >
      {/* 1. Expresión original con resaltado cruzado sincronizado */}
      <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2 rounded-md border border-hairline bg-bone-deep/60 px-3 py-1.5">
        <span className="font-comfortaa text-[11px] font-semibold text-mute">Expresión analizada</span>
        <HighlightedExpression expression={expression} ranges={highlightedRanges} />
      </div>

      {/* 2. Estado compacto de las 3 fases obligatorias */}
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
        {phases.map(({ key, title, data }) => {
          const style = STATUS_STYLE[data.status];
          return (
            <div key={key} className="rounded-md border border-hairline px-2.5 py-2">
              <div className="flex items-center justify-between gap-1">
                <span className="font-comfortaa text-[11px] font-semibold text-graphite">{title}</span>
                <span
                  className={`inline-flex items-center gap-1 rounded border px-1.5 py-0.5 font-rubik text-[10px] font-medium ${style.tone}`}
                >
                  <StatusIcon status={data.status} />
                  {style.label}
                </span>
              </div>
              <p className="mt-1 font-rubik text-[11px] leading-snug text-mute">{data.detail}</p>
            </div>
          );
        })}
      </div>

      {/* 3. FASE 1: Análisis Léxico detallado (Chips interactivos o Tabla formal) */}
      <div className="mt-4 border-t border-hairline pt-3">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-comfortaa text-[12px] font-bold text-graphite">
              Fase 1 · Desglose léxico (Posición · Lexema · Token)
            </h3>
            <p className="font-rubik text-[11px] text-mute">
              Pasa el cursor sobre un token para ver qué se detectó y por qué; haz clic para fijarlo.
            </p>
          </div>
          <div
            role="group"
            aria-label="Modo de vista de tokens"
            className="inline-flex rounded border border-hairline-strong bg-bone p-0.5 font-comfortaa text-[10px]"
          >
            <Tooltip content="Vista compacta por fichas con inspector contextual al pasar el mouse.">
              <button
                type="button"
                onClick={() => setViewMode('chips')}
                className={`inline-flex items-center gap-1 rounded px-2 py-0.5 font-semibold transition-colors ${
                  viewMode === 'chips' ? 'bg-graphite text-bone' : 'text-mute hover:text-graphite'
                }`}
              >
                <LayoutGrid size={11} strokeWidth={1.7} />
                Chips
              </button>
            </Tooltip>
            <Tooltip content="Tabla formal de tokens (Posición, Columna, Lexema, Token y Regla)." placement="bottom-end">
              <button
                type="button"
                onClick={() => setViewMode('table')}
                className={`inline-flex items-center gap-1 rounded px-2 py-0.5 font-semibold transition-colors ${
                  viewMode === 'table' ? 'bg-graphite text-bone' : 'text-mute hover:text-graphite'
                }`}
              >
                <Table2 size={11} strokeWidth={1.7} />
                Tabla
              </button>
            </Tooltip>
          </div>
        </div>

        {scannedTokens.length > 0 || lexical.errorItem ? (
          viewMode === 'chips' ? (
            <>
              <ol className="flex flex-wrap gap-1.5">
                {scannedTokens.map((tok, i) => {
                  const isPinned = pinnedTokenIdx === i;
                  const isActive = validActiveIdx === i;
                  const isPair = activeTokenDesc?.desc.pairTokenIndex === i;
                  return (
                    <li key={`${tok.position}-${i}`}>
                      <button
                        type="button"
                        onMouseEnter={() => {
                          setInspectingLexError(false);
                          setHoveredTokenIdx(i);
                        }}
                        onMouseLeave={() => setHoveredTokenIdx(null)}
                        onFocus={() => {
                          setInspectingLexError(false);
                          setHoveredTokenIdx(i);
                        }}
                        onBlur={() => setHoveredTokenIdx(null)}
                        onClick={() => {
                          setInspectingLexError(false);
                          setPinnedTokenIdx((prev) => (prev === i ? null : i));
                        }}
                        className={`tabular inline-flex items-center gap-1.5 rounded border px-2 py-0.5 font-rubik text-[12px] transition-colors ${
                          isActive
                            ? 'border-brand bg-brand text-bone'
                            : isPair
                              ? 'border-graphite bg-bone-deep text-graphite'
                              : `${TOKEN_TONE[tok.type]} hover:border-graphite`
                        }`}
                      >
                        <span className="text-[10px] opacity-60">{i + 1}</span>
                        <span className="font-medium">{tok.lexeme}</span>
                        <span className="text-[10px] tracking-wide opacity-85">{tok.tokenName}</span>
                        {isPinned && <Pin size={10} strokeWidth={2} aria-label="Fijado" />}
                      </button>
                    </li>
                  );
                })}

                {/* Ficha en terracota del símbolo que detuvo el Lexer (p. ej. '@' en 5 @ 3) */}
                {lexical.errorItem && (
                  <li>
                    <button
                      type="button"
                      onMouseEnter={() => {
                        setHoveredTokenIdx(null);
                        setInspectingLexError(true);
                      }}
                      onMouseLeave={() => setInspectingLexError(false)}
                      onFocus={() => setInspectingLexError(true)}
                      onBlur={() => setInspectingLexError(false)}
                      className="tabular inline-flex items-center gap-1.5 rounded border border-terracotta bg-terracotta-tint px-2 py-0.5 font-rubik text-[12px] font-medium text-terracotta"
                    >
                      <span className="text-[10px]">✕</span>
                      <span>{lexical.errorItem.lexeme}</span>
                      <span className="text-[10px] tracking-wide uppercase">Error léxico</span>
                    </button>
                  </li>
                )}
              </ol>

              {/* Micro-inspector contextual: muestra el "qué y por qué" sin tapar chips ni saturar */}
              <TokenMicroInspector
                active={activeTokenDesc}
                pinned={pinnedTokenIdx !== null && validActiveIdx === pinnedTokenIdx}
                lexError={lexical.errorItem}
                forceShowError={inspectingLexError || (lexical.errorItem !== null && activeTokenDesc === null)}
              />
            </>
          ) : (
            <TokenTableView
              tokens={scannedTokens}
              parenPairs={syntax.parenPairs}
              lexError={lexical.errorItem}
              activeIdx={validActiveIdx}
              onHover={setHoveredTokenIdx}
            />
          )
        ) : (
          <p className="font-rubik text-[12px] text-mute">Sin tokens para mostrar.</p>
        )}
      </div>

      {/* 4. FASE 2: Análisis Sintáctico detallado (Escalera de precedencia + Checklist de 4 reglas) */}
      <div className="mt-4 border-t border-hairline pt-3">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-comfortaa text-[12px] font-bold text-graphite">
            Fase 2 · Reglas de análisis sintáctico básico
          </h3>
          <span className="font-rubik text-[10px] text-mute">
            Jerarquía de precedencia y asociatividad
          </span>
        </div>

        {/* Escalera de precedencia interactiva: resalta automáticamente el nivel del token inspeccionado */}
        <ol className="mb-2.5 grid grid-cols-2 gap-1.5 sm:grid-cols-4">
          {PRECEDENCE_SUMMARY.map((level) => {
            const isHighlighted = activePrecedenceRank === level.rank;
            return (
              <li
                key={level.rank}
                className={`tabular rounded border px-2 py-1 font-rubik transition-colors ${
                  isHighlighted
                    ? 'border-brand bg-brand/10 text-graphite'
                    : 'border-hairline bg-bone-deep/40 text-graphite-soft'
                }`}
              >
                <div className="flex items-baseline justify-between gap-1 text-[11px]">
                  <span className="text-[10px] text-mute">{level.rank})</span>
                  <span className={`font-medium ${isHighlighted ? 'text-brand' : 'text-graphite'}`}>
                    {level.symbols}
                  </span>
                </div>
                <p className="mt-0.5 text-[10px] text-mute">{level.associativity}</p>
              </li>
            );
          })}
        </ol>

        {syntax.checks.length > 0 ? (
          <ul className="space-y-1.5">
            {syntax.checks.map((check) => {
              // Los errores se muestran expandidos automáticamente; las demás reglas se despliegan al clic
              const isExpanded = check.status === 'fail' || expandedCheckId === check.id;
              return (
                <li
                  key={check.id}
                  onMouseEnter={() => setHoveredCheckId(check.id)}
                  onMouseLeave={() => setHoveredCheckId(null)}
                  className={`rounded-md border transition-colors ${
                    check.status === 'fail'
                      ? 'border-terracotta/45 bg-terracotta-tint/35'
                      : 'border-hairline bg-bone hover:border-hairline-strong'
                  }`}
                >
                  <button
                    type="button"
                    aria-expanded={isExpanded}
                    onClick={() => setExpandedCheckId((prev) => (prev === check.id ? null : check.id))}
                    className="flex w-full items-start justify-between gap-2 px-2.5 py-1.5 text-left"
                  >
                    <div className="flex min-w-0 items-start gap-2">
                      <CheckIcon status={check.status} />
                      <div className="min-w-0">
                        <span className="font-comfortaa text-[11px] font-bold text-graphite">
                          {check.title}
                        </span>
                        <span className="ml-2 font-rubik text-[11px] text-graphite-soft">
                          {check.summary}
                        </span>
                      </div>
                    </div>
                    <ChevronDown
                      size={13}
                      strokeWidth={1.7}
                      className={`mt-0.5 shrink-0 text-mute transition-transform ${isExpanded ? 'rotate-180' : ''}`}
                    />
                  </button>
                  {isExpanded && (
                    <div className="border-t border-hairline px-3 py-1.5 font-rubik text-[11px] leading-relaxed text-graphite-soft">
                      <span className="font-medium text-graphite">Por qué: </span>
                      {check.detail}
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="font-rubik text-[12px] text-mute">
            Ingresa una expresión para revisar las 4 reglas sintácticas.
          </p>
        )}
      </div>
    </Section>
  );
}

/** Renderiza la expresión original iluminando exactamente el lexema o paréntesis inspeccionado. */
function HighlightedExpression({
  expression,
  ranges,
}: {
  expression: string;
  ranges: readonly { start: number; end: number; tone: 'active' | 'pair' | 'error' }[];
}) {
  if (expression.trim().length === 0) {
    return <code className="tabular font-rubik text-[13px] font-medium text-mute">— (vacía)</code>;
  }
  if (ranges.length === 0) {
    return <code className="tabular font-rubik text-[13px] font-medium text-graphite">{expression}</code>;
  }

  return (
    <code className="tabular font-rubik text-[13px] font-medium tracking-wide text-graphite">
      {Array.from(expression).map((ch, idx) => {
        const isError = ranges.some((r) => r.tone === 'error' && idx >= r.start && idx < r.end);
        const isActive = ranges.some((r) => r.tone === 'active' && idx >= r.start && idx < r.end);
        const isPair = ranges.some((r) => r.tone === 'pair' && idx >= r.start && idx < r.end);

        let cls = '';
        if (isError) cls = 'rounded-sm bg-terracotta px-0.5 text-bone';
        else if (isActive) cls = 'rounded-sm bg-brand px-0.5 text-bone';
        else if (isPair) cls = 'bg-operator-tint/70 text-graphite';

        return (
          <span key={idx} className={cls}>
            {ch}
          </span>
        );
      })}
    </code>
  );
}

/** Tarjeta compacta de 2 líneas que muestra la explicación del token enfocado sin saturar la pantalla. */
function TokenMicroInspector({
  active,
  pinned,
  lexError,
  forceShowError,
}: {
  active: { token: Token; desc: ReturnType<typeof describeToken> } | null;
  pinned: boolean;
  lexError: LexicalBreakdown['errorItem'];
  forceShowError: boolean;
}) {
  if (forceShowError && lexError) {
    return (
      <div className="mt-2.5 rounded-md border border-terracotta/45 bg-terracotta-tint/40 px-3 py-2 font-rubik text-[11px] leading-snug">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 font-medium text-terracotta">
          <span>
            Detención léxica en columna {lexError.position + 1}: lexema &quot;{lexError.lexeme}&quot;
          </span>
        </div>
        <p className="mt-1 text-graphite-soft">
          <span className="font-medium text-graphite">Por qué: </span>
          {lexError.reason}
        </p>
      </div>
    );
  }

  if (!active) {
    return (
      <div className="mt-2.5 flex items-center gap-2 rounded-md border border-dashed border-hairline-strong px-3 py-2 font-rubik text-[11px] text-mute">
        <Info size={13} strokeWidth={1.6} className="shrink-0" aria-hidden />
        <span>
          Inspecciona cualquier ficha pasando el cursor encima (o haz clic para dejar fija la explicación).
        </span>
      </div>
    );
  }

  const { token, desc } = active;
  const colLabel = desc.colStart === desc.colEnd ? `col. ${desc.colStart}` : `cols. ${desc.colStart}–${desc.colEnd}`;

  return (
    <div className="mt-2.5 rounded-md border border-hairline-strong bg-bone-deep/55 px-3 py-2 font-rubik text-[11px] leading-snug">
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
        <div className="flex flex-wrap items-center gap-1.5 text-graphite">
          <span className="tabular font-semibold">
            #{desc.order} · &quot;{token.lexeme}&quot;
          </span>
          <span className="text-mute">({colLabel})</span>
          <span className="text-mute">→</span>
          <span className="rounded border border-hairline-strong bg-bone px-1.5 py-0.5 font-medium text-graphite">
            {token.tokenName}
          </span>
          <span className="text-graphite-soft">· {desc.category}</span>
        </div>
        <div className="flex items-center gap-1.5 text-[10px] text-mute">
          <span>{desc.role}</span>
          {pinned && (
            <span className="rounded bg-brand/15 px-1.5 py-0.5 font-medium text-brand">Fijado</span>
          )}
        </div>
      </div>
      <p className="mt-1 text-graphite-soft">
        <span className="font-medium text-graphite">Por qué se detectó así: </span>
        {desc.reason}
      </p>
    </div>
  );
}

/** Vista tabular formal de tokens (Posición · Columna · Lexema · Token · Regla / Detalle). */
function TokenTableView({
  tokens,
  parenPairs,
  lexError,
  activeIdx,
  onHover,
}: {
  tokens: readonly Token[];
  parenPairs: SyntaxBreakdown['parenPairs'];
  lexError: LexicalBreakdown['errorItem'];
  activeIdx: number | null;
  onHover: (idx: number | null) => void;
}) {
  return (
    <div className="scrollbar-thin max-h-52 overflow-auto rounded-md border border-hairline">
      <table className="w-full border-collapse text-left font-rubik text-[11px]">
        <thead className="sticky top-0 bg-bone-deep text-[10px] tracking-wide text-mute uppercase">
          <tr className="border-b border-hairline">
            <th className="px-2 py-1.5 font-semibold">Pos</th>
            <th className="px-2 py-1.5 font-semibold">Col</th>
            <th className="px-2 py-1.5 font-semibold">Lexema</th>
            <th className="px-2 py-1.5 font-semibold">Token</th>
            <th className="px-2 py-1.5 font-semibold">Clasificación y motivo</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-hairline">
          {tokens.map((tok, i) => {
            const d = describeToken(tok, i, parenPairs);
            const isActive = activeIdx === i;
            return (
              <tr
                key={`${tok.position}-${i}`}
                onMouseEnter={() => onHover(i)}
                onMouseLeave={() => onHover(null)}
                className={isActive ? 'bg-brand/10' : 'hover:bg-bone-deep/40'}
              >
                <td className="tabular px-2 py-1.5 text-mute">{d.order}</td>
                <td className="tabular px-2 py-1.5 text-mute">
                  {d.colStart === d.colEnd ? d.colStart : `${d.colStart}–${d.colEnd}`}
                </td>
                <td className="tabular px-2 py-1.5 font-medium text-graphite">{tok.lexeme}</td>
                <td className="px-2 py-1.5 font-medium text-graphite-soft">{tok.tokenName}</td>
                <td className="px-2 py-1.5 text-mute">
                  <span className="text-graphite-soft">{d.category}:</span> {d.role}
                </td>
              </tr>
            );
          })}
          {lexError && (
            <tr className="bg-terracotta-tint/40 text-terracotta">
              <td className="px-2 py-1.5 font-bold">✕</td>
              <td className="tabular px-2 py-1.5">{lexError.position + 1}</td>
              <td className="tabular px-2 py-1.5 font-bold">{lexError.lexeme}</td>
              <td className="px-2 py-1.5 font-bold">ERROR LÉXICO</td>
              <td className="px-2 py-1.5">{lexError.reason}</td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
