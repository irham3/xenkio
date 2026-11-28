export type MatrixOperation =
    | 'transpose'
    | 'determinant'
    | 'inverse'
    | 'add'
    | 'subtract'
    | 'multiply'
    | 'scalar-multiply'
    | 'trace'
    | 'rank'
    | 'rref'
    | 'power';

/** Exact fraction in lowest terms; `den` is always positive. */
export interface Rational {
    num: bigint;
    den: bigint;
}

export type Matrix = Rational[][];

export interface MatrixSize {
    rows: number;
    cols: number;
}

export interface OperationDef {
    id: MatrixOperation;
    label: string;
    symbol: string;
    description: string;
    isBinary: boolean;
    requiresSquare: boolean;
    hasScalarInput: boolean;
    hasPowerInput: boolean;
}

export type MatrixResult =
    | { type: 'matrix'; matrix: Matrix }
    | { type: 'scalar'; scalar: Rational }
    | { type: 'error'; error: string };
