const WORD = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main';

/** The words of a Word file, one line a paragraph. Layout, pictures, headers and footnotes are left behind. */
export async function docxText(file: Blob): Promise<string> {
    const { default: JSZip } = await import('jszip');
    const zip = await JSZip.loadAsync(await file.arrayBuffer());
    const body = await zip.file('word/document.xml')?.async('string');
    if (!body) throw new Error('This is not a Word (.docx) file.');
    const xml = new DOMParser().parseFromString(body, 'application/xml');
    return Array.from(xml.getElementsByTagNameNS(WORD, 'p'), (paragraph) =>
        Array.from(paragraph.getElementsByTagNameNS(WORD, '*'), (node) => {
            if (node.localName === 't') return node.textContent ?? '';
            if (node.localName === 'tab') return '\t';
            return node.localName === 'br' ? '\n' : '';
        }).join(''),
    ).join('\n');
}
