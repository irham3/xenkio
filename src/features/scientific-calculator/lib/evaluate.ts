export type AngleUnit = 'deg' | 'rad';

export class CalcError extends Error {}

export const FUNCTION_NAMES = [
    'asin',
    'acos',
    'atan',
    'sinh',
    'cosh',
    'tanh',
    'sqrt',
    'cbrt',
    'floor',
    'ceil',
    'round',
    'sin',
    'cos',
    'tan',
    'log2',
    'log',
    'ln',
    'abs',
    'exp',
];

// Longer names come first so "exp" is not read as the constant "e".
const TOKEN = new RegExp(
    `\\s*((?:\\d+\\.?\\d*|\\.\\d+)(?:E[+-]?\\d+)?|${FUNCTION_NAMES.join('|')}|mod|Ans|pi|π|e|√|[-+*/^!%()×÷−])\\s*`,
    'y',
);

const ALIASES: Record<string, string> = { '×': '*', '÷': '/', '−': '-', '√': 'sqrt', pi: 'π' };

interface Operand {
    value: number;
    /** True for a bare "x%", so that "200+10%" means 200 plus 10% of 200. */
    percent: boolean;
}

function tokenize(expression: string): string[] {
    const tokens: string[] = [];
    TOKEN.lastIndex = 0;
    while (TOKEN.lastIndex < expression.length) {
        const match = TOKEN.exec(expression);
        if (!match) throw new CalcError('Syntax error');
        tokens.push(ALIASES[match[1]] ?? match[1]);
    }
    return tokens;
}

const isNumber = (token: string) => /^[\d.]/.test(token);

function finite(value: number): number {
    if (Number.isNaN(value)) throw new CalcError('Not a real number');
    if (!Number.isFinite(value)) throw new CalcError('Result is undefined or too large');
    return value;
}

/** Addition that returns 0 when only binary rounding noise is left (0.1+0.2-0.3). */
function add(a: number, b: number): number {
    const sum = finite(a + b);
    if (Number.isInteger(a) && Number.isInteger(b)) return sum;
    return Math.abs(sum) <= Math.max(Math.abs(a), Math.abs(b)) * Number.EPSILON * 2 ? 0 : sum;
}

function factorial(n: number): number {
    const whole = Math.round(n);
    if (whole < 0 || Math.abs(n - whole) > 1e-9) {
        throw new CalcError('Factorial needs a whole number, 0 or more');
    }
    if (whole > 170) throw new CalcError('Factorial is too large (maximum 170!)');
    let result = 1;
    for (let i = 2; i <= whole; i++) result *= i;
    return result;
}

function trig(name: 'sin' | 'cos' | 'tan', angle: number, unit: AngleUnit): number {
    const radians = unit === 'deg' ? ((angle % 360) * Math.PI) / 180 : angle;
    // sin(180°) and cos(90°) are exactly 0; floating point leaves about 1e-16.
    const snap = (v: number) => (Math.abs(radians) > 1 && Math.abs(v) < Math.abs(radians) * Number.EPSILON * 2 ? 0 : v);
    const sin = snap(Math.sin(radians));
    const cos = snap(Math.cos(radians));
    if (name === 'sin') return sin;
    if (name === 'cos') return cos;
    if (cos === 0) throw new CalcError('tan is undefined at this angle');
    return sin / cos;
}

function applyFunction(name: string, v: number, unit: AngleUnit): number {
    const fromRadians = (r: number) => (unit === 'deg' ? (r * 180) / Math.PI : r);
    switch (name) {
        case 'sin':
        case 'cos':
        case 'tan':
            return trig(name, v, unit);
        case 'asin':
            return fromRadians(Math.asin(v));
        case 'acos':
            return fromRadians(Math.acos(v));
        case 'atan':
            return fromRadians(Math.atan(v));
        case 'sinh':
            return Math.sinh(v);
        case 'cosh':
            return Math.cosh(v);
        case 'tanh':
            return Math.tanh(v);
        case 'log':
            return Math.log10(v);
        case 'ln':
            return Math.log(v);
        case 'log2':
            return Math.log2(v);
        case 'sqrt':
            return Math.sqrt(v);
        case 'cbrt':
            return Math.cbrt(v);
        case 'abs':
            return Math.abs(v);
        case 'ceil':
            return Math.ceil(v);
        case 'floor':
            return Math.floor(v);
        case 'round':
            return Math.round(v);
        case 'exp':
            return Math.exp(v);
        default:
            throw new CalcError('Syntax error');
    }
}

/**
 * Recursive descent evaluator. Precedence, low to high:
 * + - | * / mod and implicit multiplication | unary sign | ^ (right associative) | ! %
 * Missing closing parentheses at the end are added automatically.
 */
export function evaluate(expression: string, unit: AngleUnit, ans = 0): number {
    const tokens = tokenize(expression);
    let pos = 0;

    const sum = (): number => {
        let value = product().value;
        while (tokens[pos] === '+' || tokens[pos] === '-') {
            const sign = tokens[pos++] === '+' ? 1 : -1;
            const right = product();
            value = add(value, sign * (right.percent ? value * right.value : right.value));
        }
        return value;
    };

    const product = (): Operand => {
        let result = unary();
        for (;;) {
            const next = tokens[pos];
            if (next === '*' || next === '/' || next === 'mod') {
                pos++;
                const right = unary().value;
                if (next !== '*' && right === 0) throw new CalcError('Cannot divide by zero');
                const left = result.value;
                const value = next === '*' ? left * right : next === '/' ? left / right : left % right;
                result = { value: finite(value), percent: false };
            } else if (next !== undefined && !['+', '-', '^', '!', '%', ')'].includes(next)) {
                // Implicit multiplication: 2π, 2(3), (1+1)(2). "2 3" stays an error.
                if (isNumber(next) && ![')', 'π', 'e'].includes(tokens[pos - 1])) {
                    throw new CalcError('Syntax error');
                }
                result = { value: finite(result.value * unary().value), percent: false };
            } else {
                return result;
            }
        }
    };

    const unary = (): Operand => {
        if (tokens[pos] === '-' || tokens[pos] === '+') {
            const sign = tokens[pos++] === '-' ? -1 : 1;
            const operand = unary();
            return { value: sign * operand.value, percent: operand.percent };
        }
        const base = postfix();
        if (tokens[pos] !== '^') return base;
        pos++;
        return { value: finite(base.value ** unary().value), percent: false };
    };

    const postfix = (): Operand => {
        let result: Operand = { value: primary(), percent: false };
        while (tokens[pos] === '!' || tokens[pos] === '%') {
            result =
                tokens[pos++] === '!'
                    ? { value: factorial(result.value), percent: false }
                    : { value: result.value / 100, percent: true };
        }
        return result;
    };

    const group = (): number => {
        const value = sum();
        if (tokens[pos] === ')') pos++;
        else if (pos < tokens.length) throw new CalcError('Syntax error');
        return value;
    };

    const primary = (): number => {
        const token = tokens[pos++];
        if (token === undefined) throw new CalcError('Incomplete expression');
        if (isNumber(token)) return finite(Number(token));
        if (token === 'π') return Math.PI;
        if (token === 'e') return Math.E;
        if (token === 'Ans') return ans;
        if (token === '(') return group();
        if (!FUNCTION_NAMES.includes(token)) throw new CalcError('Syntax error');
        if (tokens[pos++] !== '(') throw new CalcError(`${token} needs parentheses`);
        return finite(applyFunction(token, group(), unit));
    };

    const value = sum();
    if (pos < tokens.length) {
        throw new CalcError(tokens[pos] === ')' ? 'Unbalanced parentheses' : 'Syntax error');
    }
    return value;
}

/** 14 significant digits hide binary noise; very large or small values use E notation. */
export function formatNumber(value: number): string {
    if (Number.isSafeInteger(value)) return String(value);
    const rounded = Number(value.toPrecision(14));
    const size = Math.abs(rounded);
    if (size !== 0 && (size >= 1e15 || size < 1e-6)) {
        return rounded.toExponential().replace('e', 'E');
    }
    return String(rounded);
}
