import type { JsMinifierStats } from '../types';

type JsTokenType = 'comment' | 'string' | 'template' | 'regex' | 'number' | 'word' | 'punct';

interface JsToken {
    type: JsTokenType;
    text: string;
    /** Whitespace, line breaks and blank lines between this token and the previous one. */
    space: boolean;
    newline: boolean;
    blank: boolean;
    /** For "{" and "}": the braces delimit a block, not an object literal. */
    block?: boolean;
    /** For ")": closes an if/for/while head, so a regex may follow. */
    endsHead?: boolean;
}

const SPACE = /\s+/y;
const LINE_BREAK = /\r\n|[\n\r\u2028\u2029]/;
const HASHBANG = /#![^\n\r]*/y;
const COMMENT = /\/\/[^\n\r\u2028\u2029]*|\/\*[\s\S]*?\*\//y;
const STRING = /"[^"\\\n\r]*(?:\\(?:\r\n|[\s\S])[^"\\\n\r]*)*"|'[^'\\\n\r]*(?:\\(?:\r\n|[\s\S])[^'\\\n\r]*)*'/y;
// One chunk of a template literal: from "`" or the "}" closing a placeholder, to "`" or "${".
const TEMPLATE = /[`}][^`\\$]*(?:(?:\\[\s\S]|\$(?!\{))[^`\\$]*)*(?:`|\$\{)/y;
const REGEX = /\/(?![*/])(?:[^\\/[\n\r\u2028\u2029]|\\.|\[(?:[^\\\]\n\r\u2028\u2029]|\\.)*\])+\/[$\p{ID_Continue}]*/uy;
const NUMBER = /(?:0[xXbBoO][0-9a-fA-F_]+|(?:\d[\d_]*(?:\.(?:\d[\d_]*)?)?|\.\d[\d_]*)(?:[eE][+-]?\d[\d_]*)?)n?/y;
const WORD =
    /(?:[$_#\p{ID_Start}]|\\u(?:[0-9a-fA-F]{4}|\{[0-9a-fA-F]+\}))(?:[$\u200c\u200d\p{ID_Continue}]|\\u(?:[0-9a-fA-F]{4}|\{[0-9a-fA-F]+\}))*/uy;
const PUNCT =
    /\.\.\.|>>>=|===|!==|>>>|<<=|>>=|\*\*=|&&=|\|\|=|\?\?=|=>|==|!=|<=|>=|&&|\|\||\?\?|\?\.(?!\d)|\+\+|--|<<|>>|\*\*|\+=|-=|\*=|\/=|%=|&=|\|=|\^=|[{}()[\];,<>+\-*/%&|^!~?:=.@]/y;

const words = (list: string) => new Set(list.split(' '));

// Keywords after which an expression (and therefore a regex literal) starts.
const EXPRESSION_KEYWORDS = words('return typeof instanceof in of new delete void throw case do else yield await');
const HEAD_KEYWORDS = words('if while for with');
const CLOSERS: Record<string, string> = { ')': '(', ']': '[', '}': '{' };

interface OpenBracket {
    char: string;
    block: boolean;
    endsHead: boolean;
}

function tokenize(source: string): JsToken[] {
    const tokens: JsToken[] = [];
    const open: OpenBracket[] = [];
    let position = 0;
    let space = false;
    let breaks = 0;
    // Last two code tokens (comments excluded), needed to tell "/" division from a regex.
    let last: JsToken | undefined;
    let beforeLast: JsToken | undefined;

    const read = (pattern: RegExp): string | null => {
        pattern.lastIndex = position;
        return pattern.exec(source)?.[0] ?? null;
    };

    const fail = (message: string): never => {
        const line = source.slice(0, position).split(LINE_BREAK).length;
        throw new Error(`${message} on line ${line}. JSX and TypeScript are not supported.`);
    };

    const regexAllowed = (): boolean => {
        if (!last) return true;
        if (last.type === 'word') return EXPRESSION_KEYWORDS.has(last.text) && beforeLast?.text !== '.';
        if (last.type === 'template') return last.text.endsWith('${');
        if (last.type !== 'punct') return false;
        if (last.text === ')') return last.endsHead === true;
        if (last.text === '}') return last.block === true;
        return last.text !== ']' && last.text !== '++' && last.text !== '--';
    };

    // After ":" a brace is an object value, unless the colon ends a case clause or label.
    const colonStartsBlock = (): boolean => {
        const parent = open[open.length - 1];
        if (parent && !(parent.char === '{' && parent.block)) return false;
        for (let i = tokens.length - 2; i >= 0; i--) {
            const { text } = tokens[i];
            if (text === '?') return false;
            if (text === 'case' || text === 'default' || text === ';' || text === '{' || text === '}') break;
        }
        return true;
    };

    const opensBlock = (): boolean => {
        if (!last) return true;
        if (last.type === 'word')
            return !EXPRESSION_KEYWORDS.has(last.text) || last.text === 'do' || last.text === 'else';
        if (last.type !== 'punct') return false;
        if (last.text === ':') return colonStartsBlock();
        return [')', '{', '}', ';', '=>'].includes(last.text);
    };

    const push = (type: JsTokenType, text: string, extra: Pick<JsToken, 'block' | 'endsHead'> = {}) => {
        const token: JsToken = { type, text, space, newline: breaks > 0, blank: breaks > 1, ...extra };
        tokens.push(token);
        position += text.length;
        space = false;
        breaks = 0;
        if (type !== 'comment') {
            beforeLast = last;
            last = token;
        }
    };

    const hashbang = read(HASHBANG);
    if (hashbang) push('comment', hashbang);

    while (position < source.length) {
        const char = source[position];

        const gap = read(SPACE);
        if (gap) {
            space = true;
            breaks += gap.split(LINE_BREAK).length - 1;
            position += gap.length;
            continue;
        }

        if (char === '/' && (source[position + 1] === '/' || source[position + 1] === '*')) {
            push('comment', read(COMMENT) ?? fail('Unterminated comment'));
            continue;
        }

        if (char === '"' || char === "'") {
            push('string', read(STRING) ?? fail('Unterminated string'));
            continue;
        }

        const inTemplate = char === '}' && open[open.length - 1]?.char === '${';
        if (char === '`' || inTemplate) {
            const chunk = read(TEMPLATE) ?? fail('Unterminated template literal');
            if (inTemplate) open.pop();
            if (chunk.endsWith('${')) open.push({ char: '${', block: false, endsHead: false });
            push('template', chunk);
            continue;
        }

        if (char === '/' && regexAllowed()) {
            const regex = read(REGEX);
            if (regex) {
                push('regex', regex);
                continue;
            }
        }

        const number = read(NUMBER);
        if (number) {
            push('number', number);
            continue;
        }

        const word = read(WORD);
        if (word) {
            push('word', word);
            continue;
        }

        const punct = read(PUNCT) ?? fail(`Unexpected character ${JSON.stringify(char)}`);
        if (punct === '(') {
            const endsHead =
                HEAD_KEYWORDS.has(last?.text ?? '') || (last?.text === 'await' && beforeLast?.text === 'for');
            open.push({ char: punct, block: false, endsHead });
            push('punct', punct);
        } else if (punct === '[') {
            open.push({ char: punct, block: false, endsHead: false });
            push('punct', punct);
        } else if (punct === '{') {
            const block = opensBlock();
            open.push({ char: punct, block, endsHead: false });
            push('punct', punct, { block });
        } else if (punct in CLOSERS) {
            const bracket = open.pop();
            if (bracket?.char !== CLOSERS[punct]) fail(`Unexpected "${punct}"`);
            push('punct', punct, { block: bracket?.block, endsHead: bracket?.endsHead });
        } else {
            push('punct', punct);
        }
    }

    if (open.length) fail('Missing closing bracket at the end of the code');
    return tokens;
}

/** True when writing the two tokens without a space would change how they are read. */
function needsSpace(previous: JsToken, token: JsToken): boolean {
    const a = previous.text;
    const b = token.text;
    return (
        (/[$\\\u200c\u200d\p{ID_Continue}]$/u.test(a) && /^[$\\#\u200c\u200d\p{ID_Continue}]/u.test(b)) ||
        (previous.type === 'regex' && token.type === 'word') ||
        (a.endsWith('+') && b.startsWith('+')) ||
        (a.endsWith('-') && b.startsWith('-')) ||
        (a.endsWith('/') && (b.startsWith('/') || b.startsWith('*'))) ||
        (a.endsWith('<') && b.startsWith('!')) ||
        (a.endsWith('--') && b.startsWith('>')) ||
        (previous.type === 'number' && /^\d[\d_]*$/.test(a) && b.startsWith('.'))
    );
}

const ASSIGNMENTS = '= += -= *= /= %= **= <<= >>= >>>= &= |= ^= &&= ||= ??=';
// A statement cannot end after these, so a following line break carries no meaning.
const NO_BREAK_AFTER = words(
    `{ ( [ ; , : ? . ?. ... => == === != !== < > <= >= && || ?? + - * / % ** & | ^ ! ~ << >> >>> ${ASSIGNMENTS}`,
);
// These never start a statement, so automatic semicolon insertion cannot happen before them.
// "+", "-", "/", "(", "[" and "*" are deliberately absent.
const NO_BREAK_BEFORE = words(`) ] } , ; : ? . ?. == === != !== < > <= >= && || ?? % ** & | ^ ${ASSIGNMENTS}`);

function lineBreakIsRemovable(previous: JsToken, token: JsToken): boolean {
    return (
        (previous.type === 'punct' && NO_BREAK_AFTER.has(previous.text)) ||
        (previous.type === 'template' && previous.text.endsWith('${')) ||
        (token.type === 'punct' && NO_BREAK_BEFORE.has(token.text)) ||
        (token.type === 'template' && token.text.startsWith('}'))
    );
}

const isKeptComment = (text: string) =>
    text.startsWith('/*!') || (text.startsWith('/*') && /@license|@preserve/.test(text));

/**
 * Minify JavaScript by removing comments and whitespace. Variable names are not changed,
 * and line breaks that automatic semicolon insertion may depend on are kept.
 */
export function minifyJs(js: string): string {
    const parts: string[] = [];
    let previous: JsToken | undefined;
    let newline = false;

    for (const token of tokenize(js)) {
        newline ||= token.newline;
        if (token.type === 'comment') {
            if (token.text.startsWith('#!')) {
                parts.push(token.text, '\n');
                continue;
            }
            if (isKeptComment(token.text)) parts.push(previous?.text.endsWith('/') ? ' ' : '', token.text);
            newline ||= LINE_BREAK.test(token.text);
            continue;
        }
        if (previous) {
            if (newline && !lineBreakIsRemovable(previous, token)) parts.push('\n');
            else if (needsSpace(previous, token)) parts.push(' ');
        }
        parts.push(token.text);
        previous = token;
        newline = false;
    }

    return parts.join('');
}

const BINARY_OPERATORS = words(`== === != !== < > <= >= && || ?? + - * / % ** & | ^ << >> >>> ${ASSIGNMENTS}`);
// "}" followed by one of these continues the same statement.
const BLOCK_CONTINUATIONS = words('else catch finally');
const NOT_OPERANDS = words('function import export');

function isOperand(token: JsToken): boolean {
    if (token.type === 'word') return !EXPRESSION_KEYWORDS.has(token.text) && !NOT_OPERANDS.has(token.text);
    if (token.type === 'template') return token.text.endsWith('`');
    if (token.type !== 'punct') return true;
    if (token.text === '}') return token.block !== true;
    return [')', ']', '++', '--'].includes(token.text);
}

interface Frame {
    char: string;
    block: boolean;
    indented: boolean;
    ternaries: number;
}

/** Re-indent JavaScript. Existing line breaks are kept, so the code behaves the same. */
export function beautifyJs(js: string, indent: string, margin = ''): string {
    const frames: Frame[] = [{ char: '', block: true, indented: false, ternaries: 0 }];
    let level = 0;
    let output = '';
    let previous: JsToken | undefined;
    let code: JsToken | undefined;
    let codeBefore: JsToken | undefined;
    // Whether the previous operator was binary, or a ternary/label colon, and wants a space after it.
    let spaceAfter = false;

    for (const token of tokenize(js)) {
        const { text } = token;
        const isPunct = token.type === 'punct';
        const top = frames[frames.length - 1];
        const isComment = token.type === 'comment';
        const closes = isPunct && text in CLOSERS;

        let breakLine = token.newline;
        if (previous?.type === 'comment' && !previous.text.startsWith('/*')) breakLine = true;
        if (code && !(isComment && !token.newline)) {
            if (code.text === '{' && text !== '}') breakLine = true;
            if (isPunct && text === '}' && code.text !== '{') breakLine = true;
            if (code.text === ';' && top.char !== '(') breakLine = true;
            if (code.text === ',' && top.char === '{' && !top.block) breakLine = true;
            if (
                code.text === '}' &&
                code.block &&
                token.type === 'word' &&
                top.char !== '(' &&
                !['else', 'catch', 'finally', 'while', 'as', 'from', 'in', 'of', 'instanceof'].includes(text)
            )
                breakLine = true;
            if (previous === code && code.text === '}' && BLOCK_CONTINUATIONS.has(text)) breakLine = false;
        }

        if (closes && frames.length > 1) {
            frames.pop();
            if (top.indented) level--;
        }
        const frame = frames[frames.length - 1];

        // A word after "." is a property name, even when it spells a keyword.
        const keyword = previous?.type === 'word' && codeBefore?.text !== '.' ? previous.text : '';

        let separator = '';
        let ternaryColon = false;
        if (isPunct && text === ':' && frame.ternaries > 0) {
            frame.ternaries--;
            ternaryColon = true;
        }

        if (!previous) {
            separator = margin;
        } else if (breakLine) {
            // Lines inside a bracket that spans several lines are indented once for that bracket.
            if (!closes && frame !== frames[0] && !frame.indented) {
                frame.indented = true;
                level++;
            }
            const continuation = text === '.' || text === '?.' ? indent : '';
            separator = `${token.blank ? '\n' : ''}\n${margin}${indent.repeat(level)}${continuation}`;
        } else if (needsSpace(previous, token) || isComment || previous.type === 'comment') {
            separator = ' ';
        } else if (
            ['(', '[', '.', '?.', '...'].includes(previous.text) ||
            [')', ']', ',', ';', '.', '?.'].includes(text)
        ) {
            separator = '';
        } else if (
            spaceAfter ||
            previous.text === ',' ||
            previous.text === ';' ||
            previous.text === '=>' ||
            text === '=>' ||
            (isPunct && text === '?') ||
            ternaryColon ||
            (isPunct && BINARY_OPERATORS.has(text) && isOperand(previous)) ||
            text === '{' ||
            (previous.text === ')' && token.type === 'word') ||
            (text === '(' && (HEAD_KEYWORDS.has(keyword) || keyword === 'switch' || keyword === 'catch')) ||
            (EXPRESSION_KEYWORDS.has(keyword) && (!isPunct || text === '!' || text === '[')) ||
            (previous.text === '}' && BLOCK_CONTINUATIONS.has(text))
        ) {
            separator = ' ';
        } else if (token.space) {
            separator = ' ';
        }

        spaceAfter =
            isPunct &&
            (text === '?' || text === ':' || (BINARY_OPERATORS.has(text) && code !== undefined && isOperand(code)));

        // Continuation lines of block comments are re-aligned under the opening "/*".
        const printed = isComment ? text.replace(/\r?\n[ \t]*(?=\*)/g, `\n${margin}${indent.repeat(level)} `) : text;
        output += separator + printed;

        if (isPunct && (text === '(' || text === '[' || text === '{')) {
            frames.push({ char: text, block: token.block === true, indented: false, ternaries: 0 });
        } else if (isPunct && text === '?') {
            frame.ternaries++;
        }

        previous = token;
        if (!isComment) {
            codeBefore = code;
            code = token;
        }
    }

    return output ? `${output}\n` : '';
}

/**
 * Calculate size and compression statistics
 */
export function calculateStats(original: string, result: string): JsMinifierStats {
    const originalSize = new Blob([original]).size;
    const resultSize = new Blob([result]).size;
    const compressionRatio = originalSize > 0 ? ((originalSize - resultSize) / originalSize) * 100 : 0;

    return {
        originalLines: original.split('\n').length,
        resultLines: result.split('\n').length,
        originalSize,
        resultSize,
        sizeDiff: resultSize - originalSize,
        compressionRatio,
    };
}
