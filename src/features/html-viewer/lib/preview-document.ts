import type { CodeFile, FileType, HtmlViewerState } from '../types';

/** Combines the HTML, CSS and JavaScript files into one document for the preview. */
export function buildMultiFileDoc(files: CodeFile[]): string {
    const contents = (type: FileType) => files.filter((f) => f.type === type).map((f) => f.content);

    // A closing tag inside the code would end the element early.
    const styles = contents('css')
        .map((css) => `<style>\n${css.replace(/<\/(style)/gi, '<\\/$1')}\n</style>`)
        .join('\n');
    // One element per file, so a syntax error in one file does not disable the others.
    const scripts = contents('js')
        .map((js) => `<script>\n${js.replace(/<\/(script)/gi, '<\\/$1')}\n</script>`)
        .join('\n');
    const html = contents('html').join('\n');

    // The comment body excludes "-->", so many leading comments cannot cause backtracking blow-ups.
    if (!/^\s*(?:<!--(?:(?!-->)[\s\S])*-->\s*)*<(?:!doctype|html)[\s>]/i.test(html)) {
        return `<!DOCTYPE html>\n<html lang="en">\n<head>\n<meta charset="UTF-8" />\n<meta name="viewport" content="width=device-width, initial-scale=1.0" />\n${styles}\n</head>\n<body>\n${html}\n${scripts}\n</body>\n</html>`;
    }

    // The HTML file is already a full document: insert the other files into it.
    const withStyles = insertBefore(html, /<\/head>|<body[\s>]/i, styles);
    return insertBefore(withStyles, /<\/body>(?![\s\S]*<\/body>)/i, scripts);
}

function insertBefore(html: string, marker: RegExp, addition: string): string {
    if (!addition) return html;
    const index = html.search(marker);
    return index === -1 ? `${html}\n${addition}` : `${html.slice(0, index)}${addition}\n${html.slice(index)}`;
}

function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === 'object' && value !== null;
}

function isCodeFile(value: unknown): value is CodeFile {
    return (
        isRecord(value) &&
        typeof value.id === 'string' &&
        typeof value.name === 'string' &&
        typeof value.content === 'string' &&
        (value.type === 'html' || value.type === 'css' || value.type === 'js')
    );
}

/** Rebuilds editor state from storage, falling back field by field when data is invalid. */
export function restoreState(saved: unknown, fallback: HtmlViewerState): HtmlViewerState {
    if (!isRecord(saved)) return fallback;
    const { viewMode, activeFileId, files, singleFileContent, previewLayout, autoRefresh } = saved;
    return {
        viewMode: viewMode === 'single' || viewMode === 'multi' ? viewMode : fallback.viewMode,
        activeFileId: typeof activeFileId === 'string' ? activeFileId : fallback.activeFileId,
        files: Array.isArray(files) && files.length > 0 && files.every(isCodeFile) ? files : fallback.files,
        singleFileContent: typeof singleFileContent === 'string' ? singleFileContent : fallback.singleFileContent,
        previewLayout:
            previewLayout === 'horizontal' || previewLayout === 'vertical' ? previewLayout : fallback.previewLayout,
        autoRefresh: typeof autoRefresh === 'boolean' ? autoRefresh : fallback.autoRefresh,
    };
}
