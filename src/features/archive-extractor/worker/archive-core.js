// Reads archives with libarchive (the archive-wasm build). Plain JavaScript because the vendored worker loads it
// as it is; the limits live here so they hold wherever an archive is read.

export const MAX_ENTRIES = 10_000;
export const MAX_BYTES = 1024 ** 3;

const CHUNK = 1 << 20;
const FILE_TYPE_MASK = 0o170000;
const REGULAR_FILE = 0o100000;
const DIRECTORY = 0o040000;
// Control characters and bidi overrides can disguise a file's real extension.
const UNSAFE_CHARACTERS = /[\u0000-\u001F\u007F-\u009F‎‏‪-‮⁦-⁩]/g;

const TOO_BIG = 'This archive unpacks to more than 1 GB, so it was stopped before filling your memory.';

/** An archive path with nothing left in it that could climb out of the folder it is unpacked into. */
export function safePath(path) {
    return path
        .replace(UNSAFE_CHARACTERS, '')
        .split(/[\\/]/)
        .filter((part) => part !== '' && part !== '.' && part !== '..')
        .join('/');
}

export function createArchiveReader(wasm, limits = { entries: MAX_ENTRIES, bytes: MAX_BYTES }) {
    const open = wasm.cwrap('open_archive', 'number', ['number', 'number', 'string', 'boolean']);
    const nextEntry = wasm.cwrap('get_next_entry', 'number', ['number']);
    const readChunk = wasm.cwrap('get_filedata', 'number', ['number', 'number']);
    const free = wasm.cwrap('archive_read_free', 'number', ['number']);
    const errorCode = wasm.cwrap('archive_errno', 'number', ['number']);
    const errorText = wasm.cwrap('archive_error_string', 'string', ['number']);
    const clearError = wasm.cwrap('archive_clear_error', null, ['number']);
    const entryName = wasm.cwrap('archive_entry_pathname_utf8', 'string', ['number']);
    const entryMode = wasm.cwrap('archive_entry_mode', 'number', ['number']);
    const entrySize = wasm.cwrap('archive_entry_size', 'number', ['number']);

    const check = (archive) => {
        if (errorCode(archive) !== 0) throw new Error(errorText(archive) || 'The archive could not be read.');
    };

    /** Calls `visit` for every entry, in archive order. */
    function walk(bytes, password, visit) {
        const input = wasm._malloc(bytes.length);
        if (!input) throw new Error('This archive is too large to hold in memory on this device.');
        let archive = 0;
        try {
            wasm.HEAP8.set(bytes, input);
            archive = open(input, bytes.length, password, false);
            check(archive);
            let index = 0;
            for (let entry = nextEntry(archive); entry; entry = nextEntry(archive), index++) {
                if (index >= limits.entries) {
                    throw new Error(`This archive has more than ${limits.entries} entries, so it was not opened.`);
                }
                if (visit(archive, entry, index) === false) return;
            }
            check(archive);
        } finally {
            if (archive) free(archive);
            wasm._free(input);
        }
    }

    /** The next piece of the current entry, or null at its end. */
    function read(archive) {
        clearError(archive);
        const buffer = readChunk(archive, CHUNK);
        if (!buffer) throw new Error(errorText(archive) || 'This file could not be read.');
        // The wrapper reports how much it read as the message of a non-error.
        const length = Number(errorText(archive));
        const piece = length > 0 ? new Uint8Array(wasm.HEAP8.buffer, buffer, length).slice() : null;
        wasm._free(buffer);
        clearError(archive);
        return piece;
    }

    /** The files inside, without unpacking them. `locked` means a password is needed to read them. */
    function list(bytes, password = '') {
        const files = [];
        let skipped = 0;
        let total = 0;
        let locked = false;
        let probed = false;
        walk(bytes, password, (archive, entry, index) => {
            const mode = entryMode(entry) & FILE_TYPE_MASK;
            const path = safePath(entryName(entry) ?? '') || `file-${index + 1}`;
            if (mode !== REGULAR_FILE) {
                if (mode !== DIRECTORY) skipped++;
                return;
            }
            const size = Number(entrySize(entry));
            total += size;
            if (total > limits.bytes) throw new Error(TOO_BIG);
            files.push({ index, path, size });
            // Encryption only shows when data is read, so one file is tried.
            if (probed || size === 0) return;
            probed = true;
            try {
                read(archive);
            } catch (error) {
                if (!/passphrase/i.test(error.message)) throw error;
                locked = true;
                clearError(archive);
            }
        });
        return { files, skipped, locked };
    }

    /** Unpacks the chosen entries (all files when `wanted` is null), counting the bytes that really come out. */
    function extract(bytes, password, wanted) {
        const out = [];
        let total = 0;
        walk(bytes, password, (archive, entry, index) => {
            if ((entryMode(entry) & FILE_TYPE_MASK) !== REGULAR_FILE) return;
            if (wanted && !wanted.has(index)) return;
            const pieces = [];
            for (let piece = read(archive); piece; piece = read(archive)) {
                total += piece.length;
                if (total > limits.bytes) throw new Error(TOO_BIG);
                pieces.push(piece);
            }
            out.push({ path: safePath(entryName(entry) ?? '') || `file-${index + 1}`, pieces });
            return !wanted || out.length < wanted.size;
        });
        return out;
    }

    return { list, extract };
}
