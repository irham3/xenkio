import { PDFDict, PDFHexString, PDFName, PDFObjectParser, PDFRawStream, PDFRef, PDFString } from 'pdf-lib';

/*
 * pdf-lib-with-encrypt 1.2.1 decrypts two things wrongly:
 * - literal strings are decrypted before their escapes are resolved, then written back
 *   unescaped, which garbles titles and links and can corrupt the whole file;
 * - cross-reference streams (never encrypted) are "decrypted", which loses the trailer.
 * Its parser methods are protected, so they are replaced through Reflect.
 */

type Parse<T> = (this: PDFObjectParser, ref?: PDFRef) => T;

interface CryptoFactory {
    algorithm: number;
    encryptMetadata: boolean;
    createCipherTransform(objectNumber: number, generation: number): {
        decryptBytes(bytes: Uint8Array): Uint8Array;
    };
}

const getFactory = (parser: PDFObjectParser): CryptoFactory | undefined =>
    Reflect.get(parser, 'cryptoFactory');

function isStoredInClear(dict: PDFDict, factory: CryptoFactory) {
    const type = dict.get(PDFName.of('Type'));
    if (type === PDFName.of('XRef')) return true;
    return type === PDFName.of('Metadata') && factory.algorithm >= 4 && !factory.encryptMetadata;
}

let installed = false;

export function installDecryptionFix() {
    if (installed) return;
    installed = true;
    const prototype = PDFObjectParser.prototype;
    const parseString: Parse<PDFString> = Reflect.get(prototype, 'parseString');
    const parseDictOrStream: Parse<PDFDict | PDFRawStream> = Reflect.get(prototype, 'parseDictOrStream');

    const fixedParseString: Parse<PDFString | PDFHexString> = function (ref) {
        const raw = parseString.call(this);
        const factory = getFactory(this);
        if (!factory || !ref) return raw;
        const bytes = factory
            .createCipherTransform(ref.objectNumber, ref.generationNumber)
            .decryptBytes(raw.asBytes());
        return PDFHexString.of(Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join(''));
    };

    const fixedParseDictOrStream: Parse<PDFDict | PDFRawStream> = function (ref) {
        const factory = getFactory(this);
        if (!factory || !ref) return parseDictOrStream.call(this, ref);
        const source: { offset(): number; moveTo(offset: number): void } = Reflect.get(this, 'bytes');
        const start = source.offset();
        const clear = parseDictOrStream.call(this);
        if (clear instanceof PDFRawStream && isStoredInClear(clear.dict, factory)) return clear;
        source.moveTo(start);
        return parseDictOrStream.call(this, ref);
    };

    Reflect.set(prototype, 'parseString', fixedParseString);
    Reflect.set(prototype, 'parseDictOrStream', fixedParseDictOrStream);
}
