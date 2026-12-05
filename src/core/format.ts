import type { NodeInfo } from './Node';
import { isOperatorSymbol, OPERATOR_TABLE } from './operators';

/**
 * Representa un número para lectura humana, eliminando el ruido de punto
 * flotante (ej. 0.30000000000000004 → 0.3).
 */
export function formatNumber(value: number): string {
  if (!Number.isFinite(value)) return String(value);
  if (Object.is(value, -0)) return '0';
  if (Number.isInteger(value)) return String(value);
  return String(Number.parseFloat(value.toPrecision(12)));
}

/** Texto de un nodo; con `pretty` usa los glifos tipográficos de `OPERATOR_TABLE`. */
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
