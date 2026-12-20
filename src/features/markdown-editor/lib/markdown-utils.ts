import { marked } from 'marked';
import { sanitizeHtml } from './sanitize-html';

/** Convert markdown to sanitised HTML. Browser only. */
export function markdownToHtml(markdown: string): string {
    try {
        return sanitizeHtml(marked.parse(markdown, { async: false, gfm: true, breaks: true }));
    } catch (error) {
        console.error('Error converting markdown:', error);
        return '<p>Error rendering markdown</p>';
    }
}

/**
 * Download content as a file
 */
export function downloadFile(content: string, filename: string, type: string): void {
    const blob = new Blob([content], { type });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
}

/**
 * Get character count from markdown
 */
export function getCharacterCount(markdown: string): number {
    return markdown.length;
}

/**
 * Get line count from markdown
 */
export function getLineCount(markdown: string): number {
    if (!markdown) return 0;
    return markdown.split('\n').length;
}

/**
 * Sample markdown content for demo
 */
export const SAMPLE_MARKDOWN = `# Garden club meeting

**Saturday, 10 am** at the community garden

We’ll plant herbs near the entrance. Please bring a pair of gloves.

## Who’s bringing what?

| Item | Volunteer |
| --- | --- |
| Basil seedlings | Sam |
| Plant labels | Mira |

## Before we leave

- [ ] Water the seedlings
- [ ] Put the tools back in the shed

> Leave the gate open for the afternoon group.
`;
