import {
    PDFArray,
    PDFDict,
    PDFDocument,
    PDFHexString,
    PDFName,
    PDFObject,
    PDFRef,
    PDFStream,
    PDFString,
} from 'pdf-lib';
import { loadPdfDocument } from '../../merge-pdf/lib/pdf-utils';
import type { DocumentMetadata, MetadataField, MetadataValues } from './fields';

const FIELDS: MetadataField[] = [
    { key: 'Title', label: 'Title', type: 'text' },
    { key: 'Author', label: 'Author', type: 'text' },
    { key: 'Subject', label: 'Subject', type: 'text' },
    { key: 'Keywords', label: 'Keywords', type: 'text' },
    { key: 'Creator', label: 'Created with', type: 'text' },
    { key: 'Producer', label: 'PDF producer', type: 'text' },
    { key: 'CreationDate', label: 'Created', type: 'date' },
    { key: 'ModDate', label: 'Modified', type: 'date' },
];

const open = async (bytes: Uint8Array) => loadPdfDocument(new Uint8Array(bytes).buffer, { updateMetadata: false });

function infoDictionary(doc: PDFDocument): PDFDict | undefined {
    const info = doc.context.lookup(doc.context.trailerInfo.Info);
    return info instanceof PDFDict ? info : undefined;
}

const dictionaryOf = (object: PDFObject) =>
    object instanceof PDFDict ? object : object instanceof PDFStream ? object.dict : null;

function readValue(info: PDFDict | undefined, { key, type }: MetadataField): string {
    const value = info?.lookup(PDFName.of(key));
    if (!(value instanceof PDFString || value instanceof PDFHexString)) return '';
    if (type === 'text') return value.decodeText();
    try {
        return value.decodeDate().toISOString();
    } catch {
        // A date the specification does not allow is shown as empty and left in the file unless changed.
        return '';
    }
}

export async function readPdf(bytes: Uint8Array): Promise<DocumentMetadata> {
    const doc = await open(bytes);
    const info = infoDictionary(doc);
    return {
        fields: FIELDS,
        values: Object.fromEntries(FIELDS.map((field) => [field.key, readValue(info, field)])),
        signed: doc.context
            .enumerateIndirectObjects()
            .some(([, object]) => dictionaryOf(object)?.has(PDFName.of('ByteRange'))),
    };
}

/** Deletes every object nothing points to, so removed metadata and old revisions leave the file. */
function dropUnreachable(doc: PDFDocument): void {
    const { context } = doc;
    const reachable = new Set<PDFRef>();
    const pending: (PDFObject | undefined)[] = [context.trailerInfo.Root, context.trailerInfo.Info];
    while (pending.length) {
        const object = pending.pop();
        if (object instanceof PDFRef) {
            if (reachable.has(object)) continue;
            reachable.add(object);
            pending.push(context.lookup(object));
        } else if (object instanceof PDFArray) {
            pending.push(...object.asArray());
        } else if (object) {
            for (const [, value] of dictionaryOf(object)?.entries() ?? []) pending.push(value);
        }
    }
    for (const [ref] of context.enumerateIndirectObjects()) if (!reachable.has(ref)) context.delete(ref);
}

/** XMP repeats the document fields, and viewers prefer it, so it never survives a save. */
async function save(doc: PDFDocument): Promise<Uint8Array<ArrayBuffer>> {
    for (const [, object] of doc.context.enumerateIndirectObjects()) {
        const dictionary = dictionaryOf(object);
        for (const key of ['Metadata', 'PieceInfo', 'LastModified']) dictionary?.delete(PDFName.of(key));
    }
    dropUnreachable(doc);
    return new Uint8Array(await doc.save({ updateFieldAppearances: false }));
}

export async function editPdf(bytes: Uint8Array, changes: MetadataValues): Promise<Uint8Array<ArrayBuffer>> {
    const doc = await open(bytes);
    let info = infoDictionary(doc);
    if (!info) {
        info = doc.context.obj({});
        doc.context.trailerInfo.Info = doc.context.register(info);
    }
    for (const { key, type } of FIELDS) {
        if (!(key in changes)) continue;
        const value = changes[key];
        if (!value) info.delete(PDFName.of(key));
        else
            info.set(
                PDFName.of(key),
                type === 'date' ? PDFString.fromDate(new Date(value)) : PDFHexString.fromText(value),
            );
    }
    return save(doc);
}

export async function cleanPdf(bytes: Uint8Array): Promise<Uint8Array<ArrayBuffer>> {
    const doc = await open(bytes);
    doc.context.trailerInfo.Info = undefined;
    return save(doc);
}
