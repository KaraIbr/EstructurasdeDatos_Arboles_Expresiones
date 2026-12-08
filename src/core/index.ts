/**
 * Capa base (Back lógico): TypeScript puro, sin dependencias de React ni del DOM.
 * Toda la lógica de léxico, sintaxis, árbol binario, recorridos, pila y evaluación vive aquí.
 */
export type { INode, IStack } from './contracts';
export * from './errors';
export * from './operators';
export { TOKEN_TYPE_LABELS, type Token, type TokenType } from './Token';
export * from './analysisDiagnostics';
export { Lexer, type LexerTrace } from './Lexer';
export { Parser, type ParserResult } from './Parser';
export { TreeNode, type NodeInfo } from './Node';
export { Stack } from './Stack';
export {
  ExpressionTree,
  type AnalysisResult,
  type PhaseStatus,
  type PhaseValidation,
  type ValidationReport,
} from './ExpressionTree';
export * from './traversals';
export * from './evaluator';
export * from './format';
export * from './notations';
export * from './storage';
export * from './testCases';
