// Strict allowlist sanitiser for rendered Markdown. The input is parsed into an inert
// document and rebuilt from scratch, so nothing that is not listed here survives.

const HTML_NAMESPACE = 'http://www.w3.org/1999/xhtml';

const ALLOWED_TAGS = new Set([
    'a',
    'abbr',
    'b',
    'blockquote',
    'br',
    'caption',
    'cite',
    'code',
    'dd',
    'del',
    'details',
    'div',
    'dl',
    'dt',
    'em',
    'figcaption',
    'figure',
    'h1',
    'h2',
    'h3',
    'h4',
    'h5',
    'h6',
    'hr',
    'i',
    'img',
    'input',
    'ins',
    'kbd',
    'li',
    'mark',
    'ol',
    'p',
    'pre',
    'q',
    's',
    'small',
    'span',
    'strong',
    'sub',
    'summary',
    'sup',
    'table',
    'tbody',
    'td',
    'tfoot',
    'th',
    'thead',
    'tr',
    'u',
    'ul',
]);

// Removed together with their content. Any other unknown tag is unwrapped.
const DROPPED_TAGS = new Set([
    'applet',
    'embed',
    'frame',
    'frameset',
    'iframe',
    'noembed',
    'noframes',
    'noscript',
    'object',
    'plaintext',
    'script',
    'select',
    'style',
    'template',
    'textarea',
    'title',
    'xmp',
]);

const ALLOWED_ATTRIBUTES: Record<string, string[]> = {
    a: ['href'],
    code: ['class'],
    details: ['open'],
    div: ['align'],
    img: ['src', 'alt', 'width', 'height'],
    input: ['type', 'checked'],
    ol: ['start'],
    p: ['align'],
    td: ['align', 'colspan', 'rowspan'],
    th: ['align', 'colspan', 'rowspan'],
};

export function isSafeUrl(url: string, usage: 'link' | 'image'): boolean {
    // Browsers ignore control characters and whitespace inside a scheme.
    const compact = Array.from(url)
        .filter((char) => char > ' ')
        .join('');
    const scheme = /^([^/?#]*?):/.exec(compact)?.[1]?.toLowerCase();
    if (scheme === undefined || scheme === 'http' || scheme === 'https') return true;
    if (usage === 'link') return scheme === 'mailto' || scheme === 'tel';
    return /^data:image\/(?:png|jpe?g|gif|webp|avif)[;,]/i.test(compact);
}

function isAllowedAttribute(tag: string, name: string, value: string): boolean {
    if (name !== 'title' && !ALLOWED_ATTRIBUTES[tag]?.includes(name)) return false;
    if (name === 'href') return isSafeUrl(value, 'link');
    if (name === 'src') return isSafeUrl(value, 'image');
    if (name === 'class') return /^language-[\w+#.-]+$/.test(value);
    return true;
}

function copySafeNodes(source: Node, target: Node, doc: Document): void {
    for (const child of Array.from(source.childNodes)) {
        if (child.nodeType === Node.TEXT_NODE) {
            target.appendChild(doc.createTextNode(child.textContent ?? ''));
            continue;
        }
        if (!(child instanceof Element) || child.namespaceURI !== HTML_NAMESPACE) continue;

        const tag = child.localName;
        if (DROPPED_TAGS.has(tag)) continue;
        if (!ALLOWED_TAGS.has(tag)) {
            copySafeNodes(child, target, doc);
            continue;
        }
        if (tag === 'input' && child.getAttribute('type') !== 'checkbox') continue;

        const element = doc.createElement(tag);
        for (const { name, value } of Array.from(child.attributes)) {
            if (isAllowedAttribute(tag, name, value)) element.setAttribute(name, value);
        }
        if (tag === 'input') element.setAttribute('disabled', '');
        const href = element.getAttribute('href');
        if (href !== null && !href.startsWith('#')) {
            // Keeps a click in the preview from replacing the editor and its unsaved text.
            element.setAttribute('target', '_blank');
            element.setAttribute('rel', 'noopener noreferrer');
        }
        copySafeNodes(child, element, doc);
        target.appendChild(element);
    }
}

/** Browser only: needs DOMParser. */
export function sanitizeHtml(html: string): string {
    const doc = new DOMParser().parseFromString(html, 'text/html');
    const output = doc.createElement('div');
    copySafeNodes(doc.body, output, doc);
    return output.innerHTML;
}
