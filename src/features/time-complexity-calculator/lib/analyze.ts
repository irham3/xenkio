import {
    CONSTANT,
    LINEAR,
    LOGARITHMIC,
    UNKNOWN,
    describe,
    isConstant,
    maxGrowth,
    multiply,
    poly,
    type Complexity,
    type Growth,
} from './growth';
import { readSource, type Source } from './source';

export interface ComplexityResult {
    time: Complexity;
    space: Complexity;
    explanation: string[];
    loopDepth: number;
    hasRecursion: boolean;
    hasDivideAndConquer: boolean;
    hasFactorial: boolean;
}

/*
 * Static heuristic, not a proof: complexity is undecidable in general. Anything the rules
 * below do not recognise is reported as Unknown instead of being guessed.
 */

const MAX_CODE_LENGTH = 20_000;

const KEYWORDS = new Set([
    'if',
    'elif',
    'else',
    'for',
    'while',
    'do',
    'switch',
    'case',
    'catch',
    'return',
    'function',
    'def',
    'class',
    'new',
    'await',
    'async',
    'in',
    'of',
    'with',
    'and',
    'or',
    'not',
    'let',
    'const',
    'var',
    'int',
    'true',
    'false',
    'null',
    'None',
    'True',
    'False',
    'typeof',
    'to',
    'range',
    'len',
]);
// A name followed by "(...) {" is not a definition after any of these.
const NOT_BEFORE_DEFINITION = new Set([
    '.',
    'if',
    'elif',
    'else',
    'while',
    'for',
    'in',
    'of',
    'return',
    'new',
    'await',
    'with',
    'and',
    'or',
    'not',
    'class',
    '=',
    '(',
    ',',
    '!',
    '&&',
    '||',
    '+',
    '-',
    '/',
    '%',
    '?',
]);
const CALLBACK_LOOPS = new Set(['forEach', 'map', 'filter', 'reduce', 'some', 'every', 'find', 'findIndex', 'flatMap']);
const COLLECTING_LOOPS = new Set(['map', 'filter', 'flatMap', 'from']);
const LINEAR_METHODS = new Set([
    'indexOf',
    'lastIndexOf',
    'includes',
    'join',
    'slice',
    'splice',
    'concat',
    'reverse',
    'flat',
    'shift',
    'unshift',
    'split',
    'index',
    'count',
    'extend',
    'remove',
]);
const COPYING_METHODS = new Set(['slice', 'concat', 'split', 'flat']);
const PYTHON_LINEAR_FUNCTIONS = new Set(['sum', 'max', 'min', 'list', 'set', 'reversed']);
const GROWING_METHODS = new Set(['push', 'append', 'appendleft', 'add', 'insert', 'set', 'put', 'push_back']);
const ASSIGNMENTS = new Set(['=', ':=', '+=', '-=', '*=', '/=', '//=', '>>=', '>>>=', '<<=', '%=', '++', '--']);

const isName = (text: string | undefined): text is string => text !== undefined && /^[\p{L}_$]/u.test(text);
const isNumber = (text: string | undefined): boolean => text !== undefined && /^\d/.test(text);

interface Range {
    from: number;
    /** Exclusive. */
    to: number;
}

interface FunctionDefinition {
    name: string;
    start: number;
    body: Range;
}

interface Cost {
    time: Growth;
    space: Growth;
}

interface RecursiveCall {
    args: Range;
    inLoop: boolean;
    loopVariables: Set<string>;
    returnAt: number;
    afterElse: boolean;
}

interface Context {
    owner: FunctionDefinition | null;
    depth: number;
    /** Product of the enclosing loops. */
    repeat: Growth;
    loopVariables: Set<string>;
    calls: RecursiveCall[];
    inComprehension: boolean;
}

interface Loop {
    header: Range;
    body: Range;
    next: number;
    keyword: string;
    line: number;
}

class Analyzer {
    private readonly functions = new Map<string, FunctionDefinition>();
    private readonly functionStarts = new Map<number, FunctionDefinition>();
    private readonly costs = new Map<string, Cost>();
    private readonly active = new Set<string>();
    private readonly midpoints = new Set<string>();
    private readonly halves = new Set<string>();
    /** Variables initialised as empty maps or lists, which grow when written by key. */
    private readonly containers = new Set<string>();
    private divisor = 2;
    readonly notes = new Set<string>();
    loopDepth = 0;
    hasRecursion = false;
    hasDivideAndConquer = false;
    hasFactorial = false;

    constructor(private readonly source: Source) {
        this.findFunctions();
        this.findHalves();
    }

    private text(index: number): string {
        return this.source.tokens[index]?.text ?? '';
    }

    private words(range: Range): string[] {
        return this.source.tokens.slice(range.from, range.to).map((token) => token.text);
    }

    private close(open: number): number {
        return this.source.partner.get(open) ?? this.source.tokens.length - 1;
    }

    // ── Structure ──

    private findFunctions(): void {
        this.source.tokens.forEach((token, index) => {
            const name = token.text;
            if (!isName(name) || KEYWORDS.has(name)) return;
            const body = this.declarationBody(index) ?? this.assignedBody(index);
            if (!body) return;
            const definition = { name, start: index, body };
            this.functions.set(name, definition);
            this.functionStarts.set(index, definition);
        });
    }

    /** `name(...) {`, including `function`, `def` and typed signatures. */
    private declarationBody(index: number): Range | null {
        if (this.text(index + 1) !== '(' || NOT_BEFORE_DEFINITION.has(this.text(index - 1))) return null;
        const afterParams = this.close(index + 1) + 1;
        for (let i = afterParams; i < afterParams + 16; i++) {
            const text = this.text(i);
            if (text === '{') return { from: i + 1, to: this.close(i) };
            if (!(isName(text) || [':', '<', '>', '[', ']', '|', '->', '*', ',', '""'].includes(text))) return null;
        }
        return null;
    }

    /** `name = (...) => body`, `name = x => body` and `name = function (...) {`. */
    private assignedBody(index: number): Range | null {
        if (this.text(index + 1) !== '=' && this.text(index + 1) !== ':') return null;
        let i = index + 2;
        if (this.text(i) === 'async') i++;
        if (this.text(i) === 'function') {
            while (i < this.source.tokens.length && this.text(i) !== '(') i++;
            const open = this.close(i) + 1;
            return this.text(open) === '{' ? { from: open + 1, to: this.close(open) } : null;
        }
        if (this.text(i) === '(') i = this.close(i) + 1;
        else if (isName(this.text(i))) i++;
        else return null;
        // Skip a return type annotation.
        if (this.text(i) === ':') {
            for (let limit = i + 8; i < limit && this.text(i) !== '=>'; i++);
        }
        if (this.text(i) !== '=>') return null;
        if (this.text(i + 1) === '{') return { from: i + 2, to: this.close(i + 1) };
        return { from: i + 1, to: this.statementEnd(i + 1) };
    }

    /** Variables that hold a midpoint (`mid = (lo + hi) / 2`) or a part cut at one. */
    private findHalves(): void {
        const all = { from: 0, to: this.source.tokens.length };
        for (const { target, value } of this.assignments(all)) {
            const words = this.words(value);
            if (/^(?:\{ \}|\[ \]|dict \( \)|new (?:Map|Object) \( \))$/.test(words.join(' ')))
                this.containers.add(target);
            const at = words.findIndex(
                (word, i) =>
                    ((word === '/' || word === '//') && Number(words[i + 1]) >= 2) ||
                    (word === '>>' && words[i + 1] === '1'),
            );
            if (at >= 0) {
                this.midpoints.add(target);
                if (words[at] !== '>>') this.divisor = Number(words[at + 1]);
            } else if (words.some((word) => this.midpoints.has(word))) {
                this.halves.add(target);
            }
        }
    }

    private assignments(range: Range): { target: string; operator: string; value: Range }[] {
        const found: { target: string; operator: string; value: Range }[] = [];
        for (let i = range.from; i < range.to; i++) {
            const operator = this.text(i);
            if (!ASSIGNMENTS.has(operator)) continue;
            const isStep = operator === '++' || operator === '--';
            const target = isName(this.text(i - 1)) ? this.text(i - 1) : isStep ? this.text(i + 1) : '';
            if (!isName(target)) continue;
            const value = { from: i + 1, to: isStep ? i + 1 : this.expressionEnd(i + 1, range.to) };
            found.push({ target, operator, value });
        }
        return found;
    }

    /** End of the expression starting at `from`: a separator, closer or new line outside brackets. */
    private expressionEnd(from: number, limit: number): number {
        let i = from;
        while (i < limit) {
            const text = this.text(i);
            if ([';', ',', ')', ']', '}'].includes(text)) break;
            if (
                i > from &&
                this.source.tokens[i].line !== this.source.tokens[i - 1].line &&
                !/^[+\-*/%&|?:=]/.test(text) &&
                !/^[+\-*/%&|?:=]/.test(this.text(i - 1))
            )
                break;
            i = text === '(' || text === '[' || text === '{' ? this.close(i) + 1 : i + 1;
        }
        return i;
    }

    private statementEnd(index: number): number {
        const text = this.text(index);
        if (text === '{') return this.close(index) + 1;
        if (text === 'for' || text === 'while' || text === 'do') return this.readLoop(index).next;
        if (text === 'if' && this.text(index + 1) === '(') {
            const end = this.statementEnd(this.close(index + 1) + 1);
            return this.text(end) === 'else' ? this.statementEnd(end + 1) : end;
        }
        let end = index;
        while (end < this.source.tokens.length) {
            end = this.expressionEnd(end, this.source.tokens.length);
            if (this.text(end) !== ',') break;
            end++;
        }
        return this.text(end) === ';' ? end + 1 : end;
    }

    private blockOrStatement(index: number): { body: Range; next: number } {
        if (this.text(index) === '{') {
            const end = this.close(index);
            return { body: { from: index + 1, to: end }, next: end + 1 };
        }
        const next = Math.max(index, this.statementEnd(index));
        return { body: { from: index, to: next }, next };
    }

    private readLoop(index: number): Loop {
        const keyword = this.text(index);
        const { line } = this.source.tokens[index];

        if (keyword === 'do' && this.text(index + 1) === '{') {
            const { body, next } = this.blockOrStatement(index + 1);
            if (this.text(next) === 'while' && this.text(next + 1) === '(') {
                const end = this.close(next + 1);
                const after = this.text(end + 1) === ';' ? end + 2 : end + 1;
                return { keyword: 'while', line, header: { from: next + 2, to: end }, body, next: after };
            }
            return { keyword, line, header: { from: index, to: index }, body, next };
        }

        let header: Range;
        let after: number;
        if (this.text(index + 1) === '(') {
            const end = this.close(index + 1);
            header = { from: index + 2, to: end };
            after = end + 1;
        } else {
            // Python, Go, Rust and pseudocode: the header runs up to the block.
            let end = index + 1;
            while (end < this.source.tokens.length && this.text(end) !== '{' && this.source.tokens[end].line === line) {
                end = this.text(end) === '(' || this.text(end) === '[' ? this.close(end) + 1 : end + 1;
            }
            header = { from: index + 1, to: end };
            after = end;
        }
        return { keyword, line, header, ...this.blockOrStatement(after) };
    }

    // ── Loops ──

    /** How many times a loop runs, as a function of n. */
    private iterations(loop: Loop): { count: Growth; variables: string[] } {
        const words = this.words(loop.header);
        const separators: number[] = [];
        for (let i = loop.header.from; i < loop.header.to; i++) {
            if (this.text(i) === ';') separators.push(i);
        }

        if (separators.length === 2) {
            const init = { from: loop.header.from, to: separators[0] };
            const condition = { from: separators[0] + 1, to: separators[1] };
            const update = { from: separators[1] + 1, to: loop.header.to };
            const variables = this.assignments({ from: init.from, to: loop.header.to }).map((a) => a.target);
            const test = this.words(condition);
            const startsAtLiteral = this.words(init).some((word, i, all) => word === '=' && isNumber(all[i + 1]));
            if (startsAtLiteral && test.length === 3 && /^<=?$/.test(test[1]) && isNumber(test[2])) {
                return { count: CONSTANT, variables };
            }
            const steps = update.from < update.to ? update : loop.body;
            return { count: this.progress(condition, steps), variables };
        }

        if (loop.keyword === 'for') {
            const inAt = words.findIndex(
                (word) => word === 'in' || word === 'of' || word === ':' || word === 'to' || word === ':=',
            );
            if (inAt >= 0) {
                const variables = words.slice(0, inAt).filter((word) => isName(word) && !KEYWORDS.has(word));
                return { count: this.rangeSize(words.slice(inAt + 1)), variables };
            }
            if (words.length === 0) return { count: UNKNOWN, variables: [] };
        }

        return { count: this.progress(loop.header, loop.body), variables: [] };
    }

    private rangeSize(words: string[]): Growth {
        if (words.includes('sqrt') || words.join('').includes('**0.5')) return poly(0.5);
        if (words[0] === 'range' || words[0] === 'xrange') {
            const args = words
                .slice(2, words.lastIndexOf(')'))
                .join(' ')
                .split(',')
                .map((arg) => arg.trim());
            if (args.every((arg) => /^-? ?\d+$/.test(arg))) return CONSTANT;
            if (args.length === 3 && !/^-? ?\d+$/.test(args[2])) return UNKNOWN;
        }
        return LINEAR;
    }

    /** Looks at how the variables in a loop condition change on each pass. */
    private progress(condition: Range, steps: Range): Growth {
        const test = this.words(condition);
        const watched = new Set(
            test.filter((word, i) => isName(word) && !KEYWORDS.has(word) && test[i - 1] !== '.' && test[i + 1] !== '('),
        );
        let linear = false;
        let logarithmic = false;

        for (const { target, operator, value } of this.assignments(steps)) {
            if (!watched.has(target)) continue;
            const words = this.words(value);
            const literalStep = words.length === 1 && isNumber(words[0]);
            const refersToItself = words.includes(target);
            if (operator === '++' || operator === '--') linear = true;
            else if (operator === '+=' || operator === '-=') {
                if (!literalStep) return UNKNOWN;
                linear = true;
            } else if (['*=', '/=', '//=', '>>=', '>>>=', '<<=', '%='].includes(operator)) logarithmic = true;
            else if (words.some((word) => this.midpoints.has(word))) logarithmic = true;
            else if (words.some((word, i) => word === '.' && /^(?:next|left|right|parent)$/.test(words[i + 1])))
                linear = true;
            else if (refersToItself || words.includes('%')) {
                const scales = words.some((word) => ['*', '/', '//', '>>', '<<', '%'].includes(word));
                const shifts = words.some((word) => word === '+' || word === '-');
                if (scales && !shifts) logarithmic = true;
                else if (shifts && !scales && words.some(isNumber)) linear = true;
                else return UNKNOWN;
            }
        }

        const body = this.words(steps);
        const calls = (methods: RegExp) =>
            body.some((word, i) => watched.has(word) && body[i + 1] === '.' && methods.test(body[i + 2] ?? ''));
        if (calls(/^(?:pop|shift|popleft|poll|remove)$/)) {
            // A container that is also refilled (BFS, DFS) depends on the data, not just n.
            if (calls(/^(?:push|append|unshift|add|offer|appendleft|extend)$/)) return UNKNOWN;
            linear = true;
        }

        if (!linear && !logarithmic) return UNKNOWN;
        if (!linear) return LOGARITHMIC;
        const squared = test.some((word, i) => isName(word) && test[i + 1] === '*' && test[i + 2] === word);
        return squared || test.includes('sqrt') ? poly(0.5) : LINEAR;
    }

    // ── Cost of a piece of code ──

    private scan(range: Range, context: Context): Cost {
        const total: Cost = { time: CONSTANT, space: CONSTANT };
        const add = (time: Growth, space: Growth = CONSTANT) => {
            total.time = maxGrowth(total.time, time);
            total.space = maxGrowth(total.space, space);
        };

        let i = range.from;
        while (i < range.to) {
            const text = this.text(i);
            const nested = this.functionStarts.get(i);
            if (nested && nested !== context.owner) {
                i = Math.max(i + 1, nested.body.to + (this.text(nested.body.to) === '}' ? 1 : 0));
            } else if (
                (text === 'for' || text === 'while' || text === 'do') &&
                this.text(i - 1) !== '.' &&
                !context.inComprehension
            ) {
                const loop = this.readLoop(i);
                const { count, variables } = this.iterations(loop);
                if (count.kind === 'unknown') {
                    this.notes.add(`Line ${loop.line}: cannot tell how many times this loop runs.`);
                } else {
                    this.notes.add(`Line ${loop.line}: loop runs ${describe(count).label} times.`);
                }
                const inner = this.enter(context, count, variables);
                const head = this.scan(loop.header, inner);
                const body = this.scan(loop.body, inner);
                add(multiply(count, maxGrowth(head.time, body.time)), maxGrowth(head.space, body.space));
                i = Math.max(i + 1, loop.next);
            } else if ((text === '(' || text === '[') && this.comprehensionLoops(i) > 0) {
                const count = poly(this.comprehensionLoops(i));
                const inner = this.scan(
                    { from: i + 1, to: this.close(i) },
                    { ...this.enter(context, count, []), inComprehension: true },
                );
                add(multiply(count, inner.time), text === '[' ? multiply(count, inner.space) : inner.space);
                this.notes.add(`Line ${this.source.tokens[i].line}: comprehension counted as a loop.`);
                i = this.close(i) + 1;
            } else if (isName(text) && this.text(i + 1) === '(') {
                i = this.call(i, context, add);
            } else {
                if (
                    text === ']' &&
                    this.text(i + 1) === '=' &&
                    context.depth > 0 &&
                    this.containers.has(this.text((this.source.partner.get(i) ?? 0) - 1))
                ) {
                    add(CONSTANT, context.repeat);
                }
                this.allocation(i, add);
                i++;
            }
        }
        return total;
    }

    private enter(context: Context, count: Growth, variables: string[]): Context {
        const depth = context.depth + (isConstant(count) ? 0 : 1);
        this.loopDepth = Math.max(this.loopDepth, depth);
        return {
            ...context,
            depth,
            repeat: multiply(context.repeat, count),
            loopVariables: new Set([...context.loopVariables, ...variables]),
        };
    }

    private comprehensionLoops(open: number): number {
        let loops = 0;
        for (let i = open + 1; i < this.close(open); i++) {
            const text = this.text(i);
            if (text === '(' || text === '[' || text === '{') i = this.close(i);
            else if (text === 'for' && i > open + 1) loops++;
        }
        return loops;
    }

    private call(index: number, context: Context, add: (time: Growth, space?: Growth) => void): number {
        const name = this.text(index);
        const isMethod = this.text(index - 1) === '.';
        const receiver = isMethod ? this.text(index - 2) : '';
        const ownCall = !isMethod || receiver === 'this' || receiver === 'self';
        const args = { from: index + 2, to: this.close(index + 1) };
        const definition = ownCall ? this.functions.get(name) : undefined;

        if (definition && definition.start !== index) {
            if (context.owner === definition) {
                let start = index;
                while (start > definition.body.from && ![';', '{', '}', 'return'].includes(this.text(start))) start--;
                context.calls.push({
                    args,
                    inLoop: context.depth > 0,
                    loopVariables: context.loopVariables,
                    returnAt: this.text(start) === 'return' ? start : -1,
                    afterElse: this.text(start - 1) === 'else' || this.text(start) === 'else',
                });
            } else {
                const cost = this.functionCost(definition);
                add(cost.time, cost.space);
            }
        } else if ((isMethod && CALLBACK_LOOPS.has(name)) || (name === 'from' && receiver === 'Array')) {
            const inner = this.scan(args, this.enter(context, LINEAR, []));
            add(multiply(LINEAR, inner.time), COLLECTING_LOOPS.has(name) ? multiply(LINEAR, inner.space) : inner.space);
            this.notes.add(`.${name}() visits every element: O(n).`);
            return args.to + 1;
        } else if (name === 'sort' || name === 'sorted') {
            add(poly(1, 1), name === 'sorted' ? LINEAR : CONSTANT);
            this.notes.add('Sorting counted as O(n log n).');
        } else if (isMethod && LINEAR_METHODS.has(name)) {
            add(LINEAR, COPYING_METHODS.has(name) ? LINEAR : CONSTANT);
            this.notes.add(`.${name}() counted as O(n).`);
        } else if (
            !isMethod &&
            this.source.indented &&
            PYTHON_LINEAR_FUNCTIONS.has(name) &&
            args.from < args.to &&
            !this.words(args).includes(',')
        ) {
            add(LINEAR, ['list', 'set', 'reversed'].includes(name) ? LINEAR : CONSTANT);
            this.notes.add(`${name}() over a collection counted as O(n).`);
        } else if (!isMethod && /^(?:merge|partition)$/i.test(name)) {
            add(LINEAR, name.toLowerCase() === 'merge' ? LINEAR : CONSTANT);
            this.notes.add(`${name}() is not shown; assumed O(n).`);
        } else if (isMethod && GROWING_METHODS.has(name) && context.depth > 0) {
            add(CONSTANT, context.repeat);
        } else if (
            !isMethod &&
            !KEYWORDS.has(name) &&
            !/^(?:Array|print|abs|str|float|String|Number|Math|Set|Map)$/.test(name) &&
            !/Array$/.test(name)
        ) {
            this.notes.add(`${name}() is not shown; assumed O(1).`);
        }
        return index + 1;
    }

    /** Memory that grows with the input: sized arrays, copies and spreads. */
    private allocation(index: number, add: (time: Growth, space?: Growth) => void): void {
        const text = this.text(index);
        let size = 0;

        if (text === 'new' && /^(?:Set|Map|\w*Array)$/.test(this.text(index + 1)) && this.text(index + 2) === '(') {
            const arg = this.text(index + 3);
            size = arg === ')' || isNumber(arg) ? 0 : 1;
        } else if (text === 'Array' && this.text(index + 1) === '(' && this.text(index - 1) !== 'new') {
            const arg = this.text(index + 2);
            size = arg === ')' || isNumber(arg) ? 0 : 1;
        } else if (text === 'new' && this.text(index + 2) === '[') {
            for (let open = index + 2; this.text(open) === '['; open = this.close(open) + 1) {
                if (this.words({ from: open + 1, to: this.close(open) }).some(isName)) size++;
            }
        } else if (text === ']' && this.text(index + 1) === '*' && isName(this.text(index + 2))) {
            size = 1;
        } else if (text === '...' && this.text(index - 1) !== '(') {
            size = 1;
        } else if (
            text === '[' &&
            this.source.indented &&
            (isName(this.text(index - 1)) || this.text(index - 1) === ']')
        ) {
            size = this.words({ from: index + 1, to: this.close(index) }).includes(':') ? 1 : 0;
        }

        if (size > 0) add(poly(size), poly(size));
    }

    // ── Functions and recursion ──

    functionCost(definition: FunctionDefinition): Cost {
        const known = this.costs.get(definition.name);
        if (known) return known;
        if (this.active.has(definition.name)) {
            this.notes.add(`${definition.name}() is part of mutual recursion, which is not analysed.`);
            return { time: UNKNOWN, space: UNKNOWN };
        }

        this.active.add(definition.name);
        const calls: RecursiveCall[] = [];
        const work = this.scan(definition.body, {
            owner: definition,
            depth: 0,
            repeat: CONSTANT,
            loopVariables: new Set(),
            calls,
            inComprehension: false,
        });
        const cost = calls.length > 0 ? this.recursionCost(definition, calls, work) : work;
        this.active.delete(definition.name);
        this.costs.set(definition.name, cost);
        return cost;
    }

    private recursionCost(definition: FunctionDefinition, calls: RecursiveCall[], work: Cost): Cost {
        this.hasRecursion = true;
        const { name, body } = definition;
        const words = this.words(body);
        const decorators = this.words({ from: Math.max(0, definition.start - 8), to: definition.start });
        const memoized =
            words.some((word) => /memo|cache|^dp$/i.test(word)) ||
            decorators.some((word) => word === 'lru_cache' || word === 'cache');
        const unknown = (reason: string): Cost => {
            this.notes.add(`${name}() is recursive, but ${reason}.`);
            return { time: UNKNOWN, space: UNKNOWN };
        };

        if (calls.some((call) => call.inLoop)) {
            if (memoized || words.some((word) => /visited|seen/i.test(word))) {
                return unknown(
                    'calls itself in a loop with memoisation or a visited set; the cost depends on the data',
                );
            }
            return (
                this.backtrackingCost(definition, calls, work) ??
                unknown('calls itself in a loop in a pattern this tool does not recognise')
            );
        }

        // Calls in different return statements or else branches do not both run.
        const perReturn = new Map<number, number>();
        let plain = 0;
        for (const call of calls) {
            if (call.returnAt >= 0) perReturn.set(call.returnAt, (perReturn.get(call.returnAt) ?? 0) + 1);
            else if (!call.afterElse || plain === 0) plain++;
        }
        const branches = Math.max(plain, ...perReturn.values());

        const kinds = new Set(calls.map((call) => this.shrinkKind(call.args)));
        if (words.some((word) => /pivot|partition/i.test(word))) {
            this.notes.add(`${name}() partitions around a pivot: average case shown, worst case is O(n²).`);
            this.hasDivideAndConquer = true;
            return {
                time: branches > 1 ? multiply(LINEAR, LOGARITHMIC) : LINEAR,
                space: maxGrowth(LOGARITHMIC, work.space),
            };
        }

        const [kind] = kinds;
        if (kinds.size !== 1 || kind === 'unknown') return unknown('it is unclear how the input shrinks');

        if (kind === 'traversal') {
            this.notes.add(
                `${name}() visits each linked node once; stack space assumes the worst-case (unbalanced) shape.`,
            );
            return { time: multiply(LINEAR, work.time), space: maxGrowth(LINEAR, work.space) };
        }
        if (kind === 'modulo') {
            this.notes.add(`${name}() shrinks by a remainder (Euclid): logarithmic depth.`);
            return { time: multiply(LOGARITHMIC, work.time), space: maxGrowth(LOGARITHMIC, work.space) };
        }
        if (kind === 'divide') {
            this.hasDivideAndConquer = true;
            this.notes.add(`${name}() makes ${branches} call(s) on 1/${this.divisor} of the input (master theorem).`);
            if (work.time.kind !== 'poly') return { time: work.time, space: work.space };
            const critical = Math.log(branches) / Math.log(this.divisor);
            let time: Growth = work.time;
            if (Math.abs(work.time.n - critical) < 1e-9) time = poly(work.time.n, work.time.log + 1);
            else if (work.time.n < critical) time = poly(critical);
            return { time, space: maxGrowth(LOGARITHMIC, work.space) };
        }

        const stack = multiply(LINEAR, work.space);
        if (branches === 1) {
            this.notes.add(`${name}() recurses once per step: O(n) depth.`);
            return { time: multiply(LINEAR, work.time), space: stack };
        }
        if (memoized) {
            this.notes.add(`${name}() is memoised: assumed one distinct input per value up to n.`);
            return { time: multiply(LINEAR, work.time), space: maxGrowth(LINEAR, work.space) };
        }
        this.notes.add(`${name}() makes ${branches} calls on a slightly smaller input without memoisation.`);
        return { time: maxGrowth({ kind: 'exp', base: branches }, work.time), space: stack };
    }

    private shrinkKind(args: Range): 'traversal' | 'modulo' | 'divide' | 'subtract' | 'unknown' {
        const words = this.words(args);
        if (words.some((word, i) => word === '.' && /^(?:left|right|next|children)$/.test(words[i + 1])))
            return 'traversal';
        if (words.includes('%')) return 'modulo';
        const halved = words.some(
            (word, i) =>
                this.midpoints.has(word) ||
                this.halves.has(word) ||
                ((word === '/' || word === '//' || word === '>>') && isNumber(words[i + 1])),
        );
        if (halved) return 'divide';
        const stepped = words.some((word, i) => (word === '-' || word === '+') && isNumber(words[i + 1]));
        return stepped || words.includes('slice') || words.includes(':') ? 'subtract' : 'unknown';
    }

    private backtrackingCost(definition: FunctionDefinition, calls: RecursiveCall[], work: Cost): Cost | null {
        const body = this.words(definition.body);
        for (const call of calls) {
            const words = this.words(call.args);
            const cuts = words.filter((word) => word === 'slice' || word === ':').length;
            const removesChoice = cuts >= 2 || words.includes('filter') || words.includes('splice');
            const movesPastChoice = words.some(
                (word, i) => call.loopVariables.has(word) && words[i + 1] === '+' && words[i + 2] === '1',
            );
            const oneLess =
                words.some((word, i) => (word === '-' || word === '+') && words[i + 1] === '1') ||
                cuts === 1 ||
                body.includes('used');

            if (!removesChoice && movesPastChoice) {
                this.notes.add(`${definition.name}() only continues after the chosen item (subsets): O(2ⁿ).`);
                return { time: { kind: 'exp', base: 2 }, space: multiply(LINEAR, work.space) };
            }
            if (removesChoice || oneLess) {
                this.hasFactorial = true;
                this.notes.add(`${definition.name}() branches over every remaining choice (permutations): O(n!).`);
                return { time: { kind: 'factorial' }, space: multiply(LINEAR, work.space) };
            }
        }
        return null;
    }

    run(): Cost {
        const context: Context = {
            owner: null,
            depth: 0,
            repeat: CONSTANT,
            loopVariables: new Set(),
            calls: [],
            inComprehension: false,
        };
        const total = this.scan({ from: 0, to: this.source.tokens.length }, context);
        for (const definition of this.functions.values()) {
            const cost = this.functionCost(definition);
            total.time = maxGrowth(total.time, cost.time);
            total.space = maxGrowth(total.space, cost.space);
        }
        return total;
    }
}

function undetermined(reason: string): ComplexityResult {
    return {
        time: describe(UNKNOWN),
        space: describe(UNKNOWN),
        explanation: [reason],
        loopDepth: 0,
        hasRecursion: false,
        hasDivideAndConquer: false,
        hasFactorial: false,
    };
}

export function analyzeCode(code: string): ComplexityResult {
    if (code.length > MAX_CODE_LENGTH) {
        return undetermined('The code is too long. Paste a single algorithm (up to 20,000 characters).');
    }
    try {
        return analyzeSource(readSource(code));
    } catch (error) {
        // Pathologically nested input exhausts the call stack.
        if (error instanceof RangeError) return undetermined('The code is nested too deeply to analyse.');
        throw error;
    }
}

function analyzeSource(source: Source): ComplexityResult {
    if (!source.balanced) return undetermined('Brackets do not match, so the structure cannot be read.');
    if (!source.tokens.some(({ text }) => ['(', '[', '{', '=', ';', 'for', 'while'].includes(text))) {
        return undetermined('This does not look like code.');
    }

    const analyzer = new Analyzer(source);
    const cost = analyzer.run();
    const explanation = Array.from(analyzer.notes);
    if (analyzer.loopDepth === 0 && !analyzer.hasRecursion && isConstant(cost.time)) {
        explanation.unshift('No input-dependent loops or recursion found.');
    }

    return {
        time: describe(cost.time),
        space: describe(cost.space),
        explanation,
        loopDepth: analyzer.loopDepth,
        hasRecursion: analyzer.hasRecursion,
        hasDivideAndConquer: analyzer.hasDivideAndConquer,
        hasFactorial: analyzer.hasFactorial,
    };
}
