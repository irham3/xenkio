export interface Token {
    text: string;
    line: number;
}

export interface Source {
    tokens: Token[];
    /** Index of the partner of every bracket token. */
    partner: Map<number, number>;
    balanced: boolean;
    /** Python-like code, where indentation was turned into braces. */
    indented: boolean;
}

const LITERALS = /"""[\s\S]*?"""|'''[\s\S]*?'''|"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|`(?:\\.|[^`\\])*`/;
const BRACE_COMMENTS = /\/\*[\s\S]*?\*\/|\/\/[^\n]*|^[ \t]*#[^\n]*/;
const INDENT_COMMENTS = /#[^\n]*/;
const TOKEN =
    /[\p{L}_$][\p{L}\p{M}\p{N}_$]*|\d+(?:\.\d+)?|\.\.\.|>>>=|>>>|<<=|>>=|\*\*=|\/\/=|=>|->|:=|\+\+|--|\+=|-=|\*=|\/=|%=|===|!==|==|!=|<=|>=|&&|\|\||>>|<<|\/\/|\*\*|\S/gu;
const BLOCK_OPENER = /^(?:async\s+)?(?:for|while|if|elif|else|def|class|with|try|except|finally)\b/;
// A Map, because identifiers such as "constructor" exist on every plain object.
const OPENERS = new Map([
    [')', '('],
    [']', '['],
    ['}', '{'],
]);

function stripNoise(code: string, comments: RegExp): string {
    // One pass, so a quote inside a comment (or the reverse) cannot confuse the other.
    const pattern = new RegExp(`(${LITERALS.source})|${comments.source}`, 'gm');
    return code.replace(pattern, (match, literal?: string) => {
        const newlines = match.replace(/[^\n]/g, '');
        return literal ? `""${newlines}` : newlines;
    });
}

/** Index of the first ':' outside brackets, or -1. */
function blockColon(line: string): number {
    let depth = 0;
    for (let i = 0; i < line.length; i++) {
        if ('([{'.includes(line[i])) depth++;
        else if (')]}'.includes(line[i])) depth--;
        else if (line[i] === ':' && depth === 0 && line[i + 1] !== '=') return i;
    }
    return -1;
}

/** Rewrites indentation blocks as braces, keeping one output line per input line. */
function addBraces(code: string): string {
    const indents = [0];
    const output: string[] = [];
    let openDepth = 0;

    for (const raw of code.split('\n')) {
        // Python braces are dictionaries and sets; they must not look like blocks.
        const text = raw.replace(/\{/g, '[').replace(/\}/g, ']').trim();
        let prefix = '';

        if (text && openDepth === 0) {
            const indent = raw.length - raw.trimStart().length;
            if (indent > indents[indents.length - 1]) {
                indents.push(indent);
                // A header ending in ':' already opened this block.
                const previous = output.findLastIndex((line) => line !== '');
                if (previous >= 0 && !output[previous].endsWith('{')) output[previous] += ' {';
                else if (previous < 0) prefix = '{ ';
            }
            while (indent < indents[indents.length - 1]) {
                indents.pop();
                prefix += '} ';
            }
        }

        openDepth = Math.max(0, openDepth + (text.match(/[([]/g)?.length ?? 0) - (text.match(/[)\]]/g)?.length ?? 0));

        let line = text;
        if (openDepth === 0 && BLOCK_OPENER.test(text)) {
            const colon = blockColon(text);
            if (colon >= 0) {
                const rest = text.slice(colon + 1).trim();
                line = rest ? `${text.slice(0, colon)} { ${rest} }` : `${text.slice(0, colon)} {`;
                // An opening header owns the block that follows, even if it is empty.
                if (!rest) {
                    output.push(prefix + line);
                    continue;
                }
            }
        }
        output.push(prefix + line);
    }

    const text = output.join('\n');
    const missing = (text.match(/\{/g)?.length ?? 0) - (text.match(/\}/g)?.length ?? 0);
    return text + '\n}'.repeat(Math.max(0, missing));
}

export function readSource(code: string): Source {
    const normalized = code.replace(/\r\n?/g, '\n').replace(/\t/g, '    ');
    const looksPython = /^[ \t]*(?:def\s+\w+\s*\(|(?:for|while|if|class)\b[^\n{]*:\s*(?:#[^\n]*)?$)/m.test(normalized);
    const indented = looksPython || !normalized.includes('{');
    const prepared = indented
        ? addBraces(stripNoise(normalized, INDENT_COMMENTS))
        : stripNoise(normalized, BRACE_COMMENTS);

    const tokens: Token[] = prepared
        .split('\n')
        .flatMap((text, index) => (text.match(TOKEN) ?? []).map((token) => ({ text: token, line: index + 1 })));

    const partner = new Map<number, number>();
    const open: number[] = [];
    let balanced = true;
    tokens.forEach(({ text }, index) => {
        if (text === '(' || text === '[' || text === '{') open.push(index);
        else if (OPENERS.has(text)) {
            const start = open.pop();
            if (start === undefined || tokens[start].text !== OPENERS.get(text)) balanced = false;
            else {
                partner.set(start, index);
                partner.set(index, start);
            }
        }
    });

    return { tokens, partner, balanced: balanced && open.length === 0, indented };
}
