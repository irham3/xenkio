import type { ChildNode, Element } from 'domhandler';
import { DomUtils, parseDocument } from 'htmlparser2';
import { markdownTable, plain } from './table';

const SKIPPED = new Set([
    'aside',
    'button',
    'canvas',
    'footer',
    'head',
    'iframe',
    'nav',
    'noscript',
    'script',
    'select',
    'style',
    'svg',
    'template',
]);
const BLOCKS = new Set(
    'address article blockquote body dd details div dl dt fieldset figcaption figure form header hr html legend li main ol p pre section summary table ul'.split(
        ' ',
    ),
);
const HEADING = /^h([1-6])$/;

const isElement = (node: ChildNode): node is Element => 'attribs' in node;
const isBlock = (node: ChildNode) => isElement(node) && (BLOCKS.has(node.name) || HEADING.test(node.name));
const squeeze = (text: string) => text.replace(/[^\S\n]+/g, ' ').replace(/ ?\n ?/g, '\n');

/** `**text**`, with the spaces kept outside the marks. */
function wrap(text: string, mark: string): string {
    const inner = text.trim();
    return inner ? text.replace(inner, () => mark + inner + mark) : text;
}

/** A link an app may show, or undefined for one that could run something, such as javascript: or data:. */
function safeLink(href = ''): string | undefined {
    // Browsers ignore control characters and spaces here, so they must not hide a scheme.
    const link = href.replace(/[\u0000-\u0020\u007f]/g, '');
    const scheme = /^([^/?#]*?):/.exec(link)?.[1].toLowerCase();
    if (!link || link.startsWith('#') || (scheme && !['http', 'https', 'mailto'].includes(scheme))) return undefined;
    return link.replace(/[()<>\\]/g, (character) => `%${character.charCodeAt(0).toString(16)}`);
}

/** Code reads best unescaped, which is only safe when nothing in it could act outside the code marks. */
function inlineCode(node: Element, escaped: string): string {
    const code = DomUtils.textContent(node).replace(/\s+/g, ' ');
    return wrap(/[<`]|\]\(/.test(code) ? escaped : code, '`');
}

/** A code block, with a fence longer than any inside it. */
function codeBlock(code: string): string {
    const longest = Math.max(2, ...Array.from(code.matchAll(/`+/g), ([run]) => run.length));
    const fence = '`'.repeat(longest + 1);
    return `${fence}\n${code}\n${fence}`;
}

function inline(nodes: ChildNode[], bold = '**'): string {
    return nodes
        .map((node) => {
            if (node.type === 'text') return plain(node.data.replace(/\s+/g, ' '));
            if (!isElement(node) || SKIPPED.has(node.name)) return '';
            const text = inline(node.children, bold);
            switch (node.name) {
                case 'br':
                    return '\n';
                case 'b':
                case 'strong':
                    return wrap(text, bold);
                case 'em':
                case 'i':
                    return wrap(text, '*');
                case 'code':
                    return inlineCode(node, text);
                case 'img':
                    return node.attribs.alt ? `(image: ${plain(node.attribs.alt.replace(/\s+/g, ' ').trim())})` : '';
                case 'a': {
                    const link = safeLink(node.attribs.href);
                    const label = text.trim();
                    return link && label && label !== link ? `[${label}](${link})` : text;
                }
                default:
                    return isBlock(node) ? ` ${text} ` : text;
            }
        })
        .join('');
}

const elements = (node: Element, ...names: string[]) =>
    node.children.filter((child): child is Element => isElement(child) && names.includes(child.name));

function tableRows(table: Element): string[][] {
    const rows = [table, ...elements(table, 'thead', 'tbody', 'tfoot')].flatMap((part) => elements(part, 'tr'));
    return rows.map((row) =>
        elements(row, 'td', 'th').flatMap((cell) => {
            const span = Math.min(Number(cell.attribs.colspan) || 1, 100);
            return [inline(cell.children), ...new Array<string>(span - 1).fill('')];
        }),
    );
}

function list(node: Element): string {
    return elements(node, 'li')
        .map((item, index) => {
            const marker = node.name === 'ol' ? `${index + 1}. ` : '- ';
            const text = blocksOf(item.children).join('\n');
            return marker + text.replaceAll('\n', `\n${' '.repeat(marker.length)}`);
        })
        .join('\n');
}

function block(node: Element): string[] {
    const heading = HEADING.exec(node.name);
    if (heading) {
        const text = squeeze(inline(node.children, '')).replaceAll('\n', ' ').trim();
        return text ? [`${'#'.repeat(Number(heading[1]))} ${text}`] : [];
    }
    switch (node.name) {
        case 'pre':
            return [codeBlock(DomUtils.textContent(node).replace(/^\n/, '').trimEnd())];
        case 'ul':
        case 'ol':
            return [list(node)];
        case 'table': {
            // Pages laid out with tables have one cell in a row, or tables inside tables.
            const rows = tableRows(node);
            const isLayout =
                rows.every((row) => row.length < 2) || DomUtils.getElementsByTagName('table', node).length > 1;
            return isLayout ? rows.flat().map((text) => squeeze(text).trim()) : [markdownTable(rows)];
        }
        case 'blockquote':
            return [blocksOf(node.children).join('\n\n').replace(/^/gm, '> ')];
        default:
            return blocksOf(node.children);
    }
}

/** The blocks in `nodes`. Text between blocks becomes a paragraph of its own. */
function blocksOf(nodes: ChildNode[]): string[] {
    const blocks: string[] = [];
    let loose: ChildNode[] = [];
    const flush = () => {
        blocks.push(squeeze(inline(loose)).trim());
        loose = [];
    };
    for (const node of nodes) {
        if (isElement(node) && SKIPPED.has(node.name)) continue;
        // An inline element such as a link may still hold blocks.
        const holdsBlocks = isElement(node) && !isBlock(node) && DomUtils.existsOne(isBlock, node.children);
        if (isElement(node) && (isBlock(node) || holdsBlocks)) {
            flush();
            blocks.push(...(holdsBlocks ? blocksOf(node.children) : block(node)));
        } else {
            loose.push(node);
        }
    }
    flush();
    return blocks.filter(Boolean);
}

/** The readable part of a web page as Markdown, without its menus, scripts and styles. */
export function htmlToMarkdown(html: string): string {
    const document = parseDocument(html);
    const [main] = DomUtils.getElementsByTagName('main', document, true, 1);
    const isMain = main !== undefined && DomUtils.textContent(main).trim().length > 200;
    return blocksOf(isMain ? main.children : document.children).join('\n\n');
}
