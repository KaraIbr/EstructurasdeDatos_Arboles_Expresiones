import { ExpressionError } from './errors';

function fmt(value: number): string {
  if (Number.isInteger(value)) return String(value);
  return String(Number.parseFloat(value.toPrecision(12)));
}

/** Operadores aritméticos binarios admitidos por el analizador. */
export type Operator = '+' | '-' | '*' | '/' | '^' | '%';

export type Associativity = 'left' | 'right';

export interface OperatorSpec {
  readonly symbol: Operator;
  /**
   * Símbolo reconocido en la cadena de entrada.
   * Soporta 1 o más caracteres (p. ej. cambiar '^' por '**' en tiempo real).
   */
  readonly inputSymbol: string;
  /**
   * Habilita o deshabilita el operador en 1 línea durante la defensa en vivo
   * (p. ej. deshabilitar temporalmente '%').
   */
  readonly enabled: boolean;
  /** Nombre del token léxico exigido para distinguir cada operador entre sí. */
  readonly tokenName: string;
  /** Glifo tipográfico para presentación visual. */
  readonly glyph: string;
  readonly name: string;
  /**
   * Nivel de precedencia interno (mayor valor = mayor prioridad):
   *  - 1: +, -       (izquierda a derecha)
   *  - 2: *, /, %    (izquierda a derecha)
   *  - 3: ^          (derecha a izquierda)
   * Los paréntesis () tienen la máxima prioridad estructural.
   */
  readonly precedence: number;
  readonly associativity: Associativity;
  readonly evaluate: (izquierdo: number, derecho: number) => number;
}

/**
 * Fuente única de verdad de operadores, tokens léxicos, precedencia, asociatividad y cálculo.
 * Diseñada para localizar y modificar reglas en tiempo real durante la defensa (40 pts).
 */
export const OPERATOR_TABLE: Readonly<Record<Operator, OperatorSpec>> = {
  '+': {
    symbol: '+',
    inputSymbol: '+',
    enabled: true,
    tokenName: 'SUMA',
    glyph: '+',
    name: 'Suma',
    precedence: 1,
    associativity: 'left',
    evaluate: (izq, der) => izq + der,
  },
  '-': {
    symbol: '-',
    inputSymbol: '-',
    enabled: true,
    tokenName: 'RESTA',
    glyph: '−',
    name: 'Resta',
    precedence: 1,
    associativity: 'left',
    evaluate: (izq, der) => izq - der,
  },
  '*': {
    symbol: '*',
    inputSymbol: '*',
    enabled: true,
    tokenName: 'MULTIPLICACIÓN',
    glyph: '×',
    name: 'Multiplicación',
    precedence: 2,
    associativity: 'left',
    evaluate: (izq, der) => izq * der,
  },
  '/': {
    symbol: '/',
    inputSymbol: '/',
    enabled: true,
    tokenName: 'DIVISIÓN',
    glyph: '÷',
    name: 'División',
    precedence: 2,
    associativity: 'left',
    evaluate: (izq, der) => {
      if (der === 0) {
        throw new ExpressionError(
          'DIVISION_BY_ZERO',
          `División entre cero: ${fmt(izq)} / ${fmt(der)} no está definida.`,
        );
      }
      return izq / der;
    },
  },
  '%': {
    symbol: '%',
    inputSymbol: '%',
    enabled: true,
    tokenName: 'MÓDULO',
    glyph: '%',
    name: 'Módulo',
    precedence: 2,
    associativity: 'left',
    evaluate: (izq, der) => {
      if (der === 0) {
        throw new ExpressionError(
          'MODULO_BY_ZERO',
          `Módulo entre cero: ${fmt(izq)} % ${fmt(der)} no está definido.`,
        );
      }
      return izq % der;
    },
  },
  '^': {
    symbol: '^',
    inputSymbol: '^',
    enabled: true,
    tokenName: 'POTENCIA',
    glyph: '^',
    name: 'Potencia',
    precedence: 3,
    associativity: 'right',
    evaluate: (izq, der) => izq ** der,
  },
};

export const OPERATORS: readonly Operator[] = Object.keys(OPERATOR_TABLE) as Operator[];

/** Devuelve los operadores habilitados ordenados por longitud de `inputSymbol` descendente. */
export function getEnabledOperators(): OperatorSpec[] {
  return OPERATORS.map((op) => OPERATOR_TABLE[op])
    .filter((spec) => spec.enabled)
    .sort((a, b) => b.inputSymbol.length - a.inputSymbol.length);
}

export function isOperatorSymbol(symbol: string): symbol is Operator {
  return Object.prototype.hasOwnProperty.call(OPERATOR_TABLE, symbol);
}

/**
 * Reglas configurables del análisis léxico y sintáctico básico.
 */
export const LEXER_RULES = {
  /** Si es `true`, exige al menos un dígito antes del punto decimal (ej. 0.5 sí, .5 no). */
  requireLeadingDigitOnDecimal: false,
};

export const PARSER_RULES = {
  /**
   * Modo binario estricto (`false`): coincide con la especificación oficial FP34
   * ("Se requieren operadores binarios; no es obligatorio implementar operadores unarios").
   */
  allowUnarySign: false,
};

/** Descripción legible de los niveles de precedencia para UI y documentación. */
export const PRECEDENCE_SUMMARY: readonly {
  readonly rank: number;
  readonly symbols: string;
  readonly associativity: string;
}[] = [
  { rank: 1, symbols: '( )', associativity: 'Agrupación' },
  { rank: 2, symbols: '^', associativity: 'Derecha → Izquierda' },
  { rank: 3, symbols: '*  /  %', associativity: 'Izquierda → Derecha' },
  { rank: 4, symbols: '+  -', associativity: 'Izquierda → Derecha' },
];
