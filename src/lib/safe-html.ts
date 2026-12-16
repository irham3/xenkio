import { marked } from 'marked';

const ALLOWED_TAGS = new Set([
    'a',
    'b',
    'blockquote',
    'br',
    'code',
    'del',
    'div',
    'em',
    'h1',
    'h2',
    'h3',
    'h4',
    'h5',
    'h6',
    'hr',
    'i',
    'img',
    'li',
    'ol',
    'p',
    'pre',
    's',
    'span',
    'strong',
    'sub',
    'sup',
    'table',
    'tbody',
    'td',
    'th',
    'thead',
    'tr',
    'u',
    'ul',
]);

/** Elements whose content must disappear with them. */
const DROPPED_TAGS = new Set(['script', 'style', 'template', 'iframe', 'object', 'noscript', 'svg', 'math']);

const PLAIN_ATTRIBUTES = ['alt', 'title', 'colspan', 'rowspan', 'align', 'start'];

function copySafe(source: Node, target: Node, doc: Document): void {
    for (const node of Array.from(source.childNodes)) {
        if (node.nodeType === Node.TEXT_NODE) {
            target.appendChild(doc.createTextNode(node.textContent ?? ''));
            continue;
        }
        if (!(node instanceof Element)) continue;

        const tag = node.localName;
        if (DROPPED_TAGS.has(tag)) continue;
        if (!ALLOWED_TAGS.has(tag)) {
            copySafe(node, target, doc);
            continue;
        }

        const clean = doc.createElement(tag);
        for (const name of PLAIN_ATTRIBUTES) {
            const value = node.getAttribute(name);
            if (value !== null) clean.setAttribute(name, value);
        }
        const href = node.getAttribute('href');
        if (tag === 'a' && href && /^(https?:|mailto:|#)/i.test(href.trim())) {
            clean.setAttribute('href', href);
            clean.setAttribute('target', '_blank');
            clean.setAttribute('rel', 'noopener noreferrer');
        }
        // Remote images would tell their host that the document was opened.
        const src = node.getAttribute('src');
        if (tag === 'img' && src && /^data:image\//i.test(src)) clean.setAttribute('src', src);

        copySafe(node, clean, doc);
        target.appendChild(clean);
    }
}

/**
 * Rebuilds HTML that came out of a file from an allowlist, so that markup hidden in it cannot run scripts
 * or load anything.
 */
export function sanitizeHtml(html: string): string {
    const parsed = new DOMParser().parseFromString(html, 'text/html');
    const clean = document.implementation.createHTMLDocument('');
    copySafe(parsed.body, clean.body, clean);
    return clean.body.innerHTML;
}

export const markdownToSafeHtml = (markdown: string): string =>
    sanitizeHtml(marked.parse(markdown, { async: false, gfm: true }));
