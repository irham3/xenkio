/** Web and email addresses are the only ones a link may open; anything else (such as javascript:) is refused. */
export function cleanUrl(input: string): string | null {
    const text = input.trim();
    if (!text) return null;
    const withScheme = /^[a-z][a-z0-9+.-]*:/i.test(text)
        ? text
        : /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(text)
          ? `mailto:${text}`
          : `https://${text}`;
    try {
        const url = new URL(withScheme);
        return ['http:', 'https:', 'mailto:'].includes(url.protocol) ? url.href : null;
    } catch {
        return null;
    }
}
