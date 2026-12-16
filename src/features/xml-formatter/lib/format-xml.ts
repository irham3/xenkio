/**
 * Re-indents or minifies XML from its own source text, so the declaration, DOCTYPE, comments, CDATA,
 * entities and attribute quoting come out as written. Only call it on XML that parsed without errors.
 */
type Node =
    | { kind: 'element'; open: string; close: string; children: Node[]; raw: string }
    | { kind: 'text' | 'cdata' | 'other'; raw: string };

type Element = Extract<Node, { kind: 'element' }>;

const TOKEN =
    /(<!--[\s\S]*?-->)|(<!\[CDATA\[[\s\S]*?\]\]>)|(<\?[\s\S]*?\?>)|(<!DOCTYPE(?:[^[>"']|"[^"]*"|'[^']*'|\[(?:<!--[\s\S]*?-->|"[^"]*"|'[^']*'|[^\]"'])*\])*>)|(<(?:[^<>"']|"[^"]*"|'[^']*')*>)|([^<]+)/g;

function parse(xml: string): Node[] {
    const root: Node[] = [];
    const stack: { element: Element; start: number }[] = [];
    let children = root;

    for (const match of xml.matchAll(TOKEN)) {
        const [token, comment, cdata, instruction, doctype, tag, text] = match;
        if (text !== undefined) children.push({ kind: 'text', raw: token });
        else if (cdata !== undefined) children.push({ kind: 'cdata', raw: token });
        else if (comment ?? instruction ?? doctype) children.push({ kind: 'other', raw: token });
        else if (tag.startsWith('</')) {
            const open = stack.pop();
            if (!open) continue;
            open.element.close = token;
            open.element.raw = xml.slice(open.start, match.index + token.length);
            children = stack.at(-1)?.element.children ?? root;
        } else {
            const element: Element = { kind: 'element', open: token, close: '', children: [], raw: token };
            children.push(element);
            if (!token.endsWith('/>')) {
                stack.push({ element, start: match.index });
                children = element.children;
            }
        }
    }
    return root;
}

const isBlank = (node: Node) => node.kind === 'text' && !node.raw.trim();

/** Whitespace inside such an element is part of its content, so it is copied as written. */
function keepsContent({ open, children }: Element): boolean {
    if (/\sxml:space\s*=\s*(["'])preserve\1/.test(open)) return true;
    const hasMarkup = children.some((child) => child.kind === 'element' || child.kind === 'other');
    return !hasMarkup || children.some((child) => child.kind === 'cdata' || (child.kind === 'text' && !isBlank(child)));
}

function print(node: Node, indent: string, depth: number, lines: string[]) {
    const pad = indent.repeat(depth);
    if (node.kind !== 'element' || !node.close || keepsContent(node)) {
        if (!isBlank(node)) lines.push(pad + node.raw.trim());
        return;
    }
    lines.push(pad + node.open);
    for (const child of node.children) print(child, indent, depth + 1, lines);
    lines.push(pad + node.close);
}

/** `indent` is the text of one level; an empty string minifies. */
export function formatXml(xml: string, indent: string): string {
    const lines: string[] = [];
    for (const node of parse(xml.replace(/^\uFEFF/, ''))) print(node, indent, 0, lines);
    return lines.join(indent ? '\n' : '');
}
