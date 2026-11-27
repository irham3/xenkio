import type { LoadingStrategy } from '../types';

/** Formats neither parser can read; converting them would produce binary garbage. */
const UNSUPPORTED: Record<string, string> = {
    doc: 'Old .doc files are not supported. Save the document as .docx first.',
    xls: 'Old .xls files are not supported. Save the workbook as .xlsx first.',
    ppt: 'Old .ppt files are not supported. Save the presentation as .pptx first.',
    msg: 'Outlook .msg files are not supported.',
};

/** Containers that only the full MarkItDown engine can unpack. */
const PRELOAD_ONLY = new Set(['epub', 'zip']);

export function fileExtension(name: string): string {
    return name.includes('.') ? name.slice(name.lastIndexOf('.') + 1).toLowerCase() : '';
}

export function unsupportedReason(name: string, strategy: LoadingStrategy): string | null {
    const ext = fileExtension(name);
    if (UNSUPPORTED[ext]) return UNSUPPORTED[ext];
    if (strategy === 'lazy' && PRELOAD_ONLY.has(ext)) {
        return `.${ext} files need the "Preload All" loading strategy.`;
    }
    return null;
}

/** Unique "<name>.md" entry names, so report.pdf and report.docx do not overwrite each other. */
export function markdownFileNames(names: string[]): string[] {
    const taken = new Set<string>();
    return names.map((name) => {
        const base = name.replace(/\.[^/.]+$/, '');
        let candidate = `${base}.md`;
        for (let n = 2; taken.has(candidate.toLowerCase()); n++) candidate = `${base} (${n}).md`;
        taken.add(candidate.toLowerCase());
        return candidate;
    });
}
