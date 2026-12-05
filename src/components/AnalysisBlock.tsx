import { AlertCircle, CheckCircle2, Clock, MinusCircle } from 'lucide-react';
import {
  PRECEDENCE_SUMMARY,
  type PhaseStatus,
  type Token,
  type ValidationReport,
} from '../core';
import { Section } from './Section';

interface AnalysisBlockProps {
  expression: string;
  tokens: readonly Token[];
  validation: ValidationReport;
}

const STATUS_STYLE: Record<PhaseStatus, { label: string; tone: string }> = {
  valid: { label: 'Válido', tone: 'text-brand border-brand/40 bg-brand/10' },
  error: { label: 'Error', tone: 'text-terracotta border-terracotta/40 bg-terracotta-tint' },
  pending: { label: 'Pendiente', tone: 'text-graphite-soft border-hairline-strong bg-bone-deep' },
  skipped: { label: 'Detenido', tone: 'text-mute border-hairline bg-bone' },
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

const TOKEN_TONE: Record<Token['type'], string> = {
  NUMBER: 'border-hairline-strong bg-bone text-graphite',
  OPERATOR: 'border-operator/50 bg-operator-tint/60 text-operator',
  LPAREN: 'border-graphite/35 bg-bone-deep text-graphite-soft',
  RPAREN: 'border-graphite/35 bg-bone-deep text-graphite-soft',
};

/**
 * Muestra la expresión original analizada, el estado de las tres fases
 * (léxico, sintáctico, evaluación) y la secuencia de tokens con Posición,
 * Lexema y nombre específico de Token (NÚMERO, SUMA, POTENCIA, MÓDULO, etc.).
 */
export function AnalysisBlock({ expression, tokens, validation }: AnalysisBlockProps) {
  const phases = [
    { key: 'lexical', title: '1. Léxico', data: validation.lexical },
    { key: 'syntax', title: '2. Sintáctico', data: validation.syntax },
    { key: 'evaluation', title: '3. Evaluación', data: validation.evaluation },
  ] as const;

  return (
    <Section
      label="0"
      title="Análisis léxico y validaciones"
      aside={
        <span className="tabular font-rubik text-[11px] text-mute">
          {tokens.length} {tokens.length === 1 ? 'token' : 'tokens'}
        </span>
      }
    >
      {/* Expresión original */}
      <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2 rounded-md border border-hairline bg-bone-deep/60 px-3 py-1.5">
        <span className="font-comfortaa text-[11px] font-semibold text-mute">Expresión original</span>
        <code className="tabular font-rubik text-[13px] font-medium text-graphite">
          {expression.trim().length > 0 ? expression : '— (vacía)'}
        </code>
      </div>

      {/* Estado de validaciones por fase */}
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

      {/* Secuencia de tokens (Posición · Lexema · Token) */}
      <div className="mt-3">
        <div className="mb-1.5 flex flex-wrap items-baseline justify-between gap-2">
          <span className="font-comfortaa text-[11px] font-semibold text-mute">
            Tokens reconocidos (Posición · Lexema · Token)
          </span>
          <span className="font-rubik text-[10px] text-mute">
            Precedencia: {PRECEDENCE_SUMMARY.map((p) => `${p.rank}) ${p.symbols}`).join('  ·  ')}
          </span>
        </div>
        {tokens.length > 0 ? (
          <ol className="flex flex-wrap gap-1.5">
            {tokens.map((tok, i) => (
              <li
                key={`${tok.position}-${i}`}
                title={`Posición ${i + 1} (columna ${tok.position + 1}): Lexema '${tok.lexeme}' → Token ${tok.tokenName}`}
                className={`tabular inline-flex items-center gap-1.5 rounded border px-2 py-0.5 font-rubik text-[12px] ${TOKEN_TONE[tok.type]}`}
              >
                <span className="text-[10px] opacity-55">{i + 1}</span>
                <span className="font-medium">{tok.lexeme}</span>
                <span className="text-[10px] tracking-wide opacity-80">{tok.tokenName}</span>
              </li>
            ))}
          </ol>
        ) : (
          <p className="font-rubik text-[12px] text-mute">
            {validation.lexical.status === 'error'
              ? 'Procesamiento detenido por error léxico.'
              : 'Sin tokens para mostrar.'}
          </p>
        )}
      </div>
    </Section>
  );
}
