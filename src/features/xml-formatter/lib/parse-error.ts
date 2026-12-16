export interface XmlError {
    message: string;
    line?: number;
    column?: number;
}

/** Reads the text of a browser's `parsererror` element. Chrome and Safari word it one way, Firefox another. */
export function readParseError(text: string): XmlError {
    const webkit = /error on line (\d+) at column (\d+): *([^\n]*)/.exec(text);
    if (webkit) return { line: Number(webkit[1]), column: Number(webkit[2]), message: webkit[3].trim() };

    const gecko = /XML Parsing Error: *([^\n]*)[\s\S]*?Line Number (\d+), Column (\d+)/.exec(text);
    if (gecko) return { line: Number(gecko[2]), column: Number(gecko[3]), message: gecko[1].trim() };

    return { message: text.trim() || 'The XML is not well formed.' };
}

/** The first problem the browser's XML parser finds, or null when the document is well formed. */
export function validateXml(xml: string): XmlError | null {
    const doc = new DOMParser().parseFromString(xml.replace(/^\uFEFF/, ''), 'application/xml');
    const error = doc.getElementsByTagName('parsererror')[0];
    return error ? readParseError(error.textContent ?? '') : null;
}
