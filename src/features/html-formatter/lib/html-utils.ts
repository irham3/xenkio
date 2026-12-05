import type { HtmlFormatterOptions, HtmlFormatterResult, FormatStats } from '../types';
import { beautifyCss } from '../../css-minifier/lib/css-minifier-utils';
import { beautifyJs } from '../../js-minifier/lib/js-minifier-utils';
import { parseJson, stringifyJson } from '../../json-formatter/lib/json-parse';

interface HtmlElement {
    type: 'element';
    /** Tag name as written (SVG names are case sensitive) and its lowercase form. */
    name: string;
    tag: string;
    attributes: string[];
    selfClosing: boolean;
    children: HtmlNode[];
    closed: boolean;
    /** Offsets of the whole element in the source, used to copy it verbatim. */
    start: number;
    end: number;
}

type HtmlNode =
    | HtmlElement
    | { type: 'text'; value: string }
    /** Comments, doctype, processing instructions and stray closing tags. */
    | { type: 'markup'; value: string };

const words = (list: string) => new Set(list.split(' '));

const VOID_ELEMENTS = words('area base br col embed hr img input keygen link meta param source track wbr');
const RAW_TEXT_ELEMENTS = words('script style textarea title');
// Whitespace next to these elements is not rendered, so they get their own lines.
const LAYOUT_BLOCKS = words(
    'html head body header footer main nav section article aside div p ul ol li dl dt dd table caption colgroup col thead tbody tfoot tr th td form fieldset legend figure figcaption blockquote pre address details summary dialog hgroup menu h1 h2 h3 h4 h5 h6 hr option optgroup title',
);
const HIDDEN_ELEMENTS = words('base link meta script style template noscript');
const MINIFY_VERBATIM = words('pre code textarea script style');

const PARAGRAPH_CLOSERS =
    'address article aside blockquote details div dl fieldset figure footer form h1 h2 h3 h4 h5 h6 header hr main menu nav ol p pre section table ul li';
// Opening the key tag implicitly closes an open element listed in its value.
const IMPLIED_END = new Map<string, Set<string>>([
    ...Array.from(words(PARAGRAPH_CLOSERS), (tag): [string, Set<string>] => [tag, words('p')]),
    ['li', words('p li')],
    ['dt', words('p dt dd')],
    ['dd', words('p dt dd')],
    ['tr', words('p td th tr')],
    ['td', words('p td th')],
    ['th', words('p td th')],
    ['tbody', words('p td th tr thead tbody')],
    ['tfoot', words('p td th tr thead tbody')],
    ['option', words('option')],
    ['optgroup', words('option optgroup')],
    ['body', words('head')],
]);
const OPTIONAL_END = words('html head body p li dt dd tr td th thead tbody tfoot colgroup caption option optgroup');

// Elements nested deeper than this are not treated as containers, to avoid stack overflows.
const MAX_DEPTH = 500;

// HTML whitespace only: non-breaking spaces must survive.
const WHITESPACE_RUN = /[ \t\n\f\r]+/g;
const BLANK = /^[ \t\n\f\r]*$/;

const OPEN_TAG = /<([a-zA-Z][^\s/>]*)/y;
const CLOSE_TAG = /<\/([a-zA-Z][^\s/>]*)[^>]*>/y;
const ATTRIBUTE_GAP = /(?:\s|\/(?!>))*/y;
const ATTRIBUTE = /([^\s/>][^\s/>=]*)(?:\s*=\s*("[^"]*"|'[^']*'|[^\s>"']+))?/y;
const TAG_END = /\/?>/y;
const OTHER_MARKUP = /<!--[\s\S]*?(?:-->|$)|<[!?][^>]*(?:>|$)/y;

function matchAt(pattern: RegExp, source: string, position: number): RegExpExecArray | null {
    pattern.lastIndex = position;
    return pattern.exec(source);
}

function readOpenTag(source: string, position: number): HtmlElement | null {
    const open = matchAt(OPEN_TAG, source, position);
    if (!open) return null;

    const attributes: string[] = [];
    let cursor = position + open[0].length;
    for (;;) {
        cursor += matchAt(ATTRIBUTE_GAP, source, cursor)?.[0].length ?? 0;
        const end = matchAt(TAG_END, source, cursor);
        if (end) {
            return {
                type: 'element',
                name: open[1],
                tag: open[1].toLowerCase(),
                attributes,
                selfClosing: end[0] === '/>',
                children: [],
                closed: false,
                start: position,
                end: cursor + end[0].length,
            };
        }
        const attribute = matchAt(ATTRIBUTE, source, cursor);
        if (!attribute) return null;
        attributes.push(attribute[2] === undefined ? attribute[1] : `${attribute[1]}=${attribute[2]}`);
        cursor += attribute[0].length;
    }
}

function parseHtml(source: string): { nodes: HtmlNode[]; problems: string[] } {
    const nodes: HtmlNode[] = [];
    const stack: HtmlElement[] = [];
    const problems: string[] = [];
    let text = '';
    let position = 0;
    // No tag can start after the last ">"; skipping those avoids rescanning the tail for every "<".
    const lastTagEnd = source.lastIndexOf('>');

    const siblings = () => stack[stack.length - 1]?.children ?? nodes;
    const flushText = () => {
        if (text) siblings().push({ type: 'text', value: text });
        text = '';
    };
    const pop = (end: number) => {
        const element = stack.pop();
        if (!element) return;
        element.end = end;
        if (!element.closed && !OPTIONAL_END.has(element.tag)) problems.push(`Unclosed tag <${element.name}>`);
    };

    while (position < source.length) {
        if (source[position] !== '<') {
            const next = source.indexOf('<', position);
            const end = next === -1 ? source.length : next;
            text += source.slice(position, end);
            position = end;
            continue;
        }

        const markup = matchAt(OTHER_MARKUP, source, position);
        if (markup) {
            flushText();
            siblings().push({ type: 'markup', value: markup[0] });
            position += markup[0].length;
            continue;
        }

        const close = position < lastTagEnd ? matchAt(CLOSE_TAG, source, position) : null;
        if (close) {
            flushText();
            const tag = close[1].toLowerCase();
            const index = stack.map((element) => element.tag).lastIndexOf(tag);
            if (index === -1) {
                problems.push(`Unexpected closing tag </${close[1]}>`);
                siblings().push({ type: 'markup', value: close[0] });
            } else {
                while (stack.length > index + 1) pop(position);
                stack[index].closed = true;
                pop(position + close[0].length);
            }
            position += close[0].length;
            continue;
        }

        const element = position < lastTagEnd ? readOpenTag(source, position) : null;
        if (!element) {
            text += '<';
            position++;
            continue;
        }

        flushText();
        const implied = IMPLIED_END.get(element.tag);
        while (implied?.has(stack[stack.length - 1]?.tag ?? '')) pop(position);
        siblings().push(element);
        position = element.end;

        if (VOID_ELEMENTS.has(element.tag) || element.selfClosing) continue;

        if (RAW_TEXT_ELEMENTS.has(element.tag)) {
            const closing = new RegExp(`</${element.tag}(?=[\\s/>])[^>]*>`, 'ig');
            closing.lastIndex = position;
            const found = closing.exec(source);
            const content = source.slice(position, found?.index ?? source.length);
            if (content) element.children.push({ type: 'text', value: content });
            element.closed = found !== null;
            element.end = found ? closing.lastIndex : source.length;
            if (!found) problems.push(`Unclosed tag <${element.name}>`);
            position = element.end;
        } else if (stack.length < MAX_DEPTH) {
            stack.push(element);
        }
    }

    flushText();
    while (stack.length) pop(source.length);
    return { nodes, problems };
}

const openTag = (element: HtmlElement) =>
    `<${[element.name, ...element.attributes].join(' ')}${element.selfClosing ? ' />' : '>'}`;

const closeTag = (element: HtmlElement) => (element.closed ? `</${element.name}>` : '');

const normalizeNewlines = (html: string) => html.replace(/\r\n?/g, '\n');

function beautifyHtml(html: string, options: HtmlFormatterOptions): string {
    const source = normalizeNewlines(html);
    const unit = options.indentType === 'tabs' ? '\t' : ' '.repeat(options.indentSize);
    const maxLength = options.wrapLineLength;
    const verbatim = new Set(['pre', 'textarea', ...options.unformatted]);
    const lines: string[] = [];
    const blockCache = new Map<HtmlElement, boolean>();
    let blankLines = 0;

    const isBlock = (node: HtmlNode): boolean => {
        if (node.type !== 'element') return false;
        let block = blockCache.get(node);
        if (block === undefined) {
            block =
                LAYOUT_BLOCKS.has(node.tag) ||
                HIDDEN_ELEMENTS.has(node.tag) ||
                (!verbatim.has(node.tag) && node.children.some(isBlock));
            blockCache.set(node, block);
        }
        return block;
    };

    const emit = (line: string) => {
        if (blankLines && lines.length) lines.push(...Array<string>(blankLines).fill(''));
        blankLines = 0;
        lines.push(line);
    };

    const noteBlankLines = (whitespace: string) => {
        if (!options.preserveNewlines) return;
        const count = whitespace.split('\n').length - 2;
        blankLines = Math.max(blankLines, Math.min(count, options.maxPreserveNewlines));
    };

    /** Splits inline content into unbreakable words; they may only be separated where whitespace existed. */
    const toWords = (nodes: HtmlNode[]): string[] => {
        const result: string[] = [];
        let word = '';
        const breakWord = () => {
            if (word) result.push(word);
            word = '';
        };
        const visit = (node: HtmlNode) => {
            if (node.type === 'text') {
                node.value.split(WHITESPACE_RUN).forEach((part, index) => {
                    if (index) breakWord();
                    word += part;
                });
            } else if (node.type === 'markup') {
                word += node.value;
            } else if (verbatim.has(node.tag)) {
                word += source.slice(node.start, node.end);
            } else {
                word += openTag(node);
                node.children.forEach(visit);
                word += closeTag(node);
            }
        };
        nodes.forEach(visit);
        breakWord();
        return result;
    };

    const emitWords = (items: string[], margin: string) => {
        let line = '';
        for (const word of items) {
            if (line && maxLength && margin.length + line.length + 1 + word.length > maxLength) {
                emit(margin + line);
                line = word;
            } else {
                line = line ? `${line} ${word}` : word;
            }
        }
        if (line) emit(margin + line);
    };

    const blockOpenTag = (element: HtmlElement, margin: string): string => {
        const single = openTag(element);
        const { attributes, name } = element;
        const mode = options.wrapAttributes;
        const tooLong = maxLength > 0 && margin.length + single.length > maxLength;
        if (attributes.length < 2 || (mode === 'auto' && !tooLong)) return single;

        const end = element.selfClosing ? ' />' : '>';
        if (mode === 'force') return `<${name} ${attributes.join(`\n${margin}${unit}`)}${end}`;
        if (mode === 'force-aligned') {
            return `<${name} ${attributes.join(`\n${margin}${' '.repeat(name.length + 2)}`)}${end}`;
        }
        return `<${name}${attributes.map((a) => `\n${margin}${unit}${a}`).join('')}\n${margin}${end.trim()}`;
    };

    const formatEmbedded = (element: HtmlElement, content: string, margin: string): string | null => {
        const type =
            element.attributes
                .find((a) => /^type=/i.test(a))
                ?.slice(5)
                .replace(/["']/g, '')
                .toLowerCase() ?? '';
        try {
            if (element.tag === 'style') return beautifyCss(content, unit, margin);
            if (['', 'module', 'text/javascript', 'application/javascript'].includes(type))
                return beautifyJs(content, unit, margin);
            if (['application/json', 'application/ld+json', 'importmap'].includes(type)) {
                return margin + stringifyJson(parseJson(content), unit).replace(/\n/g, `\n${margin}`);
            }
            return null;
        } catch {
            // Embedded code that cannot be parsed is kept exactly as written.
            return null;
        }
    };

    const printBlock = (element: HtmlElement, margin: string) => {
        if (verbatim.has(element.tag)) {
            emit(margin + source.slice(element.start, element.end));
            return;
        }

        const open = blockOpenTag(element, margin);
        const close = closeTag(element);

        if (element.tag === 'script' || element.tag === 'style') {
            const content = element.children.map((child) => (child.type === 'text' ? child.value : '')).join('');
            if (BLANK.test(content)) {
                emit(margin + open + close);
                return;
            }
            const formatted = formatEmbedded(element, content, margin + unit);
            if (formatted === null) {
                emit(margin + open + content + close);
                return;
            }
            emit(margin + open);
            emit(formatted.replace(/\n$/, ''));
            if (close) emit(margin + close);
            return;
        }

        if (!element.children.some(isBlock)) {
            const items = toWords(element.children);
            const oneLine = open + items.join(' ') + close;
            const fits = !maxLength || margin.length + oneLine.length <= maxLength;
            if (
                VOID_ELEMENTS.has(element.tag) ||
                element.selfClosing ||
                items.length === 0 ||
                (fits && !oneLine.includes('\n'))
            ) {
                emit(margin + oneLine);
                return;
            }
        }

        emit(margin + open);
        printNodes(element.children, margin + unit);
        blankLines = 0;
        if (close) emit(margin + close);
    };

    const printNodes = (nodes: HtmlNode[], margin: string) => {
        let run: HtmlNode[] = [];
        const flushRun = () => {
            const onlyMarkup = run.every(
                (node) => node.type === 'markup' || (node.type === 'text' && BLANK.test(node.value)),
            );
            if (onlyMarkup) {
                for (const node of run) {
                    if (node.type === 'markup') emit(margin + node.value);
                    else if (node.type === 'text') noteBlankLines(node.value);
                }
            } else {
                emitWords(toWords(run), margin);
            }
            run = [];
        };

        for (const node of nodes) {
            if (node.type === 'element' && isBlock(node)) {
                flushRun();
                printBlock(node, margin);
            } else if (node.type === 'markup' && run.every((item) => item.type === 'text' && BLANK.test(item.value))) {
                flushRun();
                emit(margin + node.value);
            } else {
                run.push(node);
            }
        }
        flushRun();
    };

    printNodes(parseHtml(source).nodes, '');
    return lines.length ? `${lines.join('\n')}\n` : '';
}

/**
 * Format HTML with configurable options
 */
export function formatHtml(options: HtmlFormatterOptions): HtmlFormatterResult {
    const startTime = performance.now();
    const formatted = beautifyHtml(options.html, options);

    return {
        formatted,
        originalSize: options.html.length,
        formattedSize: formatted.length,
        executionTime: performance.now() - startTime,
    };
}

/**
 * Minify HTML by removing comments and collapsing whitespace. The content of
 * pre, code, textarea, script and style elements is copied unchanged.
 */
export function minifyHtml(html: string): string {
    const source = normalizeNewlines(html);

    const isDropped = (node: HtmlNode) =>
        node.type === 'markup' && node.value.startsWith('<!--') && !/^<!--(?:\[if|<!\[endif)/.test(node.value);
    const isLayoutBlock = (node: HtmlNode | undefined) => node?.type === 'element' && LAYOUT_BLOCKS.has(node.tag);
    const isHidden = (node: HtmlNode | undefined) => node?.type === 'element' && HIDDEN_ELEMENTS.has(node.tag);

    const serialize = (nodes: HtmlNode[], parentIsBlock: boolean): string => {
        const kept: HtmlNode[] = [];
        for (const node of nodes) {
            if (isDropped(node)) continue;
            const previous = kept[kept.length - 1];
            if (node.type === 'text' && previous?.type === 'text') {
                kept[kept.length - 1] = { type: 'text', value: previous.value + node.value };
            } else {
                kept.push(node);
            }
        }

        return kept
            .map((node, index) => {
                if (node.type === 'markup') return node.value;
                if (node.type === 'element') {
                    if (MINIFY_VERBATIM.has(node.tag)) return source.slice(node.start, node.end);
                    return openTag(node) + serialize(node.children, LAYOUT_BLOCKS.has(node.tag)) + closeTag(node);
                }

                const previous = kept[index - 1];
                const next = kept[index + 1];
                let value = node.value.replace(WHITESPACE_RUN, ' ');
                if (previous ? isLayoutBlock(previous) : parentIsBlock) value = value.replace(/^ /, '');
                if (next ? isLayoutBlock(next) : parentIsBlock) value = value.replace(/ $/, '');
                return value === ' ' && (isHidden(previous) || isHidden(next)) ? '' : value;
            })
            .join('');
    };

    return serialize(parseHtml(source).nodes, true);
}

/**
 * Calculate formatting statistics
 */
export function calculateStats(original: string, formatted: string): FormatStats {
    const originalLines = original.split('\n').length;
    const formattedLines = formatted.split('\n').length;
    const originalSize = new Blob([original]).size;
    const formattedSize = new Blob([formatted]).size;

    return {
        originalLines,
        formattedLines,
        originalSize,
        formattedSize,
        sizeDiff: formattedSize - originalSize,
        lineDiff: formattedLines - originalLines,
    };
}

/**
 * Reports the first unclosed or unmatched tag (basic structural check).
 */
export function isValidHtml(html: string): { valid: boolean; error?: string } {
    const [problem] = parseHtml(html).problems;
    return problem ? { valid: false, error: problem } : { valid: true };
}
