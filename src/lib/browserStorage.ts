import type { HistoryRecord } from '../core';

/**
 * Adaptador de almacenamiento y descarga exclusivo del navegador.
 *
 * Separación Front / Back:
 *  - `src/core/storage.ts` solo construye registros y genera el texto `.txt` (puro TypeScript).
 *  - Este archivo concentra los accesos a `window.localStorage` y `Blob` para mantener
 *    tanto el núcleo (`src/core/`) como los componentes React libres de detalles del navegador.
 */
const STORAGE_KEY = 'gu_estructuras_historial_fp34_v1';

/** Lee el historial guardado en `localStorage`; si falla o no existe, devuelve lista vacía. */
export function loadStoredHistory(): HistoryRecord[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as HistoryRecord[]) : [];
  } catch {
    return [];
  }
}

/** Persiste el historial de evaluaciones en `localStorage` sin lanzar errores si está bloqueado. */
export function saveStoredHistory(records: readonly HistoryRecord[]): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(records));
  } catch {
    // Ignorar silenciosamente si el navegador bloquea el almacenamiento local
  }
}

/** Descarga un texto plano (`.txt`) directamente en el dispositivo del usuario. */
export function downloadTextFile(filename: string, content: string): void {
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
