import { EncryptedPDFError, PDFDocument, PDFHeader, PDFInvalidObject, PDFStream } from 'pdf-lib';
import { getPdfjs } from '@/lib/pdf-worker';
import { SecurityOptions } from '../types';
import { installDecryptionFix } from './decryption-fix';

const DAMAGED = 'This file could not be read as a PDF. It may be damaged.';

function toBlob(bytes: Uint8Array) {
    return new Blob([new Uint8Array(bytes)], { type: 'application/pdf' });
}

function randomPassword() {
    const bytes = crypto.getRandomValues(new Uint8Array(16));
    return Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('');
}

/** What pdf.js, the reference decryptor here, sees in a file. */
async function inspect(bytes: Uint8Array, password?: string) {
    const pdfjs: typeof import('pdfjs-dist') = await getPdfjs();
    // pdf.js takes ownership of the buffer, so it gets a copy.
    const task = pdfjs.getDocument({ data: bytes.slice(), password });
    try {
        const doc = await task.promise;
        const { info } = await doc.getMetadata();
        const firstPage = await doc.getPage(1);
        const operators = await firstPage.getOperatorList();
        return {
            encrypted: Boolean('EncryptFilterName' in info && info.EncryptFilterName),
            pageCount: doc.numPages,
            firstPageOperators: operators.fnArray.length,
        };
    } catch (error) {
        if (error instanceof Error && error.name === 'PasswordException') {
            throw new Error(password ? 'Incorrect password. Please try again.' : 'This PDF needs a password to open. Enter it above.');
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
        const output = await doc.save();
        // Never hand back a file that lost pages or content during decryption.
        const result = await inspect(output);
        if (result.pageCount !== source.pageCount || result.firstPageOperators !== source.firstPageOperators) {
            throw new Error('Decrypted output does not match the original.');
        }
        return toBlob(output);
    } catch (error) {
        console.error(error);
        throw new Error('The password is correct, but this PDF uses an encryption variant that cannot be removed here.');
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
    const leaksPlaintext = doc.context.enumerateIndirectObjects().some(
        ([ref, object]) =>
            !(object instanceof PDFStream) && (ref.generationNumber !== 0 || object instanceof PDFInvalidObject),
    );
    if (leaksPlaintext) {
        throw new Error('This PDF has a structure that cannot be fully encrypted. Re-save it with "Print to PDF" and try again.');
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
