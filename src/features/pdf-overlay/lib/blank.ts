import { PDFArray, PDFContentStream, PDFRawStream, decodePDFRawStream, type PDFObject, type PDFPage } from 'pdf-lib';

/** Content operators that put something on the page: text, paths, images, forms and shadings. */
const PAINTS = new Set(['Tj', 'TJ', "'", '"', 'Do', 'sh', 'BI', 'f', 'F', 'f*', 'B', 'B*', 'b', 'b*', 'S', 's']);

/** Drops strings and comments so their bytes cannot pass for operators. */
function operatorsOf(source: string): string[] {
    let out = '';
    for (let i = 0; i < source.length; i++) {
        const char = source[i];
        if (char === '%') {
            while (i < source.length && source[i] !== '\n' && source[i] !== '\r') i++;
            out += ' ';
        } else if (char === '(') {
            let depth = 1;
            for (i++; i < source.length && depth > 0; i++) {
                if (source[i] === '\\') i++;
                else if (source[i] === '(') depth++;
                else if (source[i] === ')') depth--;
            }
            i--;
            out += ' ';
        } else if (char === '<' && source[i + 1] !== '<') {
            while (i < source.length && source[i] !== '>') i++;
            out += ' ';
        } else {
            out += char;
        }
    }
    return out.split(/[\s[\]<>{}/]+/);
}

function bytesOf(stream: PDFObject | undefined): Uint8Array | null {
    if (stream instanceof PDFRawStream) return decodePDFRawStream(stream).decode();
    if (stream instanceof PDFContentStream) return stream.getContents();
    return null;
}

/**
 * True when nothing is drawn on the page and it has no annotations. A scanned blank sheet is an image,
 * so it does not count as blank.
 */
export function isBlankPage(page: PDFPage): boolean {
    if ((page.node.Annots()?.size() ?? 0) > 0) return false;
    const contents = page.node.Contents();
    const streams =
        contents instanceof PDFArray
            ? Array.from({ length: contents.size() }, (_, i) => contents.lookup(i))
            : [contents ?? undefined];
    for (const stream of streams) {
        let bytes: Uint8Array | null;
        try {
            bytes = bytesOf(stream);
        } catch {
            return false;
        }
        if (bytes === null) continue;
        let source = '';
        for (let i = 0; i < bytes.length; i += 8192) {
            source += String.fromCharCode(...bytes.subarray(i, i + 8192));
        }
        if (operatorsOf(source).some((token) => PAINTS.has(token))) return false;
    }
    return true;
}
