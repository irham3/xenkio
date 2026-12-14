import { EncryptedPDFError, PDFDocument, PDFHeader, PDFInvalidObject, PDFStream } from 'pdf-lib';
import { getPdfjs, getPdfPage } from '@/lib/pdf-worker';
import type { PDFDocumentProxy } from 'pdfjs-dist';
import { SecurityOptions } from '../types';
import { installDecryptionFix } from './decryption-fix';

const DAMAGED = 'This file could not be read as a PDF. It may be damaged.';

function toBlob(bytes: Uint8Array) {
    return new Blob([new Uint8Array(bytes)], { type: 'application/pdf' });
}

function randomPassword() {
    const bytes = crypto.getRandomValues(new Uint8Array(16));
    return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
}

const INFO_KEYS = [
    'Title',
    'Author',
    'Subject',
    'Keywords',
    'Creator',
    'Producer',
    'CreationDate',
    'ModDate',
    'Custom',
];

/** Metadata, bookmarks and, page by page, text, drawing operations and annotations. */
async function describeContent(doc: PDFDocumentProxy) {
    const { info } = await doc.getMetadata();
    const outline = await doc.getOutline();
    const content = [
        JSON.stringify(INFO_KEYS.map((key) => Reflect.get(info, key))),
        JSON.stringify(outline, ['title', 'url', 'unsafeUrl', 'items']),
    ];
    // One page at a time, released afterwards, so memory stays flat on long documents.
    for (let pageNumber = 1; pageNumber <= doc.numPages; pageNumber++) {
        const page = await getPdfPage(doc, pageNumber);
        const { items } = await page.getTextContent();
        const { fnArray } = await page.getOperatorList();
        const annotations = await page.getAnnotations();
        content.push(
            JSON.stringify([
                items.map((item) => ('str' in item ? item.str : '')),
                fnArray.length,
                annotations.map((a) => [a.subtype, a.url, a.unsafeUrl, a.contentsObj?.str, a.fieldValue]),
            ]),
        );
        page.cleanup();
    }
    return content;
}

/** What pdf.js, the reference decryptor here, sees in a file. */
async function inspect(bytes: Uint8Array, password?: string) {
    const pdfjs: typeof import('pdfjs-dist') = await getPdfjs();
    // pdf.js takes ownership of the buffer, so it gets a copy.
    const task = pdfjs.getDocument({ data: bytes.slice(), password });
    try {
        const doc = await task.promise;
        const { info } = await doc.getMetadata();
        return {
            encrypted: Boolean('EncryptFilterName' in info && info.EncryptFilterName),
            content: await describeContent(doc),
        };
    } catch (error) {
        if (error instanceof Error && error.name === 'PasswordException') {
            throw new Error(
                password
                    ? 'Incorrect password. Please try again.'
                    : 'This PDF needs a password to open. Enter it above.',
            );
        }
        console.error(error);
        throw new Error(DAMAGED);
    } finally {
        await task.destroy();
    }
}

async function unlock(bytes: Uint8Array, password: string) {
    const source = await inspect(bytes, password);
    if (!source.encrypted) throw new Error('This PDF is not password protected, so there is nothing to unlock.');

    installDecryptionFix();
    try {
        const doc = await PDFDocument.load(bytes, { password, updateMetadata: false });
        // An object that failed to decrypt or parse takes everything stored inside it with it.
        if (doc.context.enumerateIndirectObjects().some(([, object]) => object instanceof PDFInvalidObject)) {
            throw new Error('Some objects could not be read.');
        }
        const output = await doc.save();
        // Never hand back a file that lost pages or content during decryption.
        const result = await inspect(output);
        if (
            result.content.length !== source.content.length ||
            result.content.some((part, index) => part !== source.content[index])
        ) {
            throw new Error('Decrypted output does not match the original.');
        }
        return toBlob(output);
    } catch (error) {
        console.error(error);
        throw new Error('The password is correct, but this PDF cannot be unlocked here without losing content.');
    }
}

async function protect(bytes: Uint8Array, options: SecurityOptions) {
    let doc: PDFDocument;
    try {
        doc = await PDFDocument.load(bytes, { updateMetadata: false });
        if (doc.getPageCount() === 0) throw new Error('No pages');
    } catch (error) {
        if (error instanceof EncryptedPDFError) {
            throw new Error('This PDF is already encrypted. Unlock it first, then protect it again.');
        }
        console.error(error);
        throw new Error(DAMAGED);
    }

    // The library writes these outside object streams, where their strings stay readable.
    const leaksPlaintext = doc.context
        .enumerateIndirectObjects()
        .some(
            ([ref, object]) =>
                !(object instanceof PDFStream) && (ref.generationNumber !== 0 || object instanceof PDFInvalidObject),
        );
    if (leaksPlaintext) {
        throw new Error(
            'This PDF has a structure that cannot be fully encrypted. Re-save it with "Print to PDF" and try again.',
        );
    }

    // The library picks the cipher from the header version; anything below 1.6 falls back to RC4.
    doc.context.header = PDFHeader.forVersion(1, 7);
    const { printing, copying, modifying, annotating } = options.permissions;
    await doc.encrypt({
        userPassword: options.password,
        // An owner password equal to the open password would let every reader lift the restrictions.
        ownerPassword: options.ownerPassword || randomPassword(),
        permissions: {
            printing: printing ? 'highResolution' : false,
            modifying,
            copying,
            annotating,
            fillingForms: modifying || annotating,
            contentAccessibility: true,
            documentAssembly: modifying,
        },
    });

    // Object streams are required: strings are only encrypted as part of them.
    return toBlob(await doc.save({ useObjectStreams: true }));
}

export async function processPdfSecurity(file: File, options: SecurityOptions): Promise<Blob> {
    const bytes = new Uint8Array(await file.arrayBuffer());
    return options.action === 'unlock' ? unlock(bytes, options.password) : protect(bytes, options);
}
