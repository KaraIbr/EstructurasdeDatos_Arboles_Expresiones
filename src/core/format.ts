import type { NodeInfo } from './Node';
import { isOperatorSymbol, OPERATOR_TABLE } from './operators';

/**
 * Representa un número para lectura humana, eliminando ruido de punto
 * flotante IEEE-754 (por ejemplo: 0.30000000000000004 → 0.3).
 */
export function formatNumber(value: number): string {
  if (!Number.isFinite(value)) return String(value);
  if (Object.is(value, -0)) return '0';
  if (Number.isInteger(value)) return String(value);
  return String(Number.parseFloat(value.toPrecision(12)));
}

/**
 * Formatea el contenido de un nodo del árbol.
 * Con `pretty = true` utiliza glifos tipográficos de `OPERATOR_TABLE` (−, ×, ÷).
 */
export function formatInfo(info: NodeInfo, pretty = false): string {
  if (typeof info === 'number') {
    const text = formatNumber(info);
    return pretty ? text.replace('-', '−') : text;
  }
  if (pretty && isOperatorSymbol(info)) {
    return OPERATOR_TABLE[info].glyph;
  }
  return info;
}

/**
 * Formatea un operando numérico para mostrar operaciones parciales.
 * Si el valor es negativo, lo envuelve entre paréntesis para lectura clara: 8 − (−2).
 */
export function formatOperand(value: number): string {
  const text = formatInfo(value, true);
  return value < 0 ? `(${text})` : text;
}
