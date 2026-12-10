/**
 * Everything that touches the age format (age-encryption.org/v1). The cryptography is
 * `age-encryption` by Filippo Valsorda; this file only feeds it and explains its errors.
 */
import { Decrypter, Encrypter, armor, generateX25519Identity, identityToRecipient } from 'age-encryption';

export type Lock = { kind: 'passphrase'; passphrase: string } | { kind: 'recipients'; recipients: string[] };

export type Key = { kind: 'passphrase'; passphrase: string } | { kind: 'identities'; identities: string[] };

/** What a file was locked with, read from its header. */
export type LockKind = Key['kind'];

export interface Sized {
    stream: ReadableStream<Uint8Array>;
    size: number;
}

const VERSION_LINE = 'age-encryption.org/v1\n';
const ARMOR_BEGIN = '-----BEGIN AGE ENCRYPTED FILE-----';
const ARMOR_END = '-----END AGE ENCRYPTED FILE-----';
const ARMOR_COLUMNS = 64;
/** Full lines are whole base64, so about 1 MB of them can be decoded at a time. */
const ARMOR_BATCH_LINES = 16_384;

export const NOT_AGE_MESSAGE = 'This is not an age file. Choose a file that ends in .age.';
export const DAMAGED_MESSAGE =
    'This file is damaged, cut short or was changed after it was encrypted. Get a fresh copy. Nothing was saved.';

export async function encrypt(input: Sized, lock: Lock): Promise<Sized> {
    const encrypter = new Encrypter();
    if (lock.kind === 'passphrase') encrypter.setPassphrase(lock.passphrase);
    else lock.recipients.forEach((recipient) => encrypter.addRecipient(recipient));
    const stream = await encrypter.encrypt(input.stream);
    return { stream, size: stream.size(input.size) };
}

/** Throws before returning when the key does not fit; a damaged body fails while the stream is read. */
export async function decrypt(input: Sized, key: Key): Promise<Sized> {
    const decrypter = new Decrypter();
    if (key.kind === 'passphrase') decrypter.addPassphrase(key.passphrase);
    else key.identities.forEach((identity) => decrypter.addIdentity(identity));
    const stream = await decrypter.decrypt(input.stream);
    return { stream, size: stream.size(input.size) };
}

/** Decodes a text-armored file piece by piece, so its size is not limited by one string. */
async function decodeArmor(file: Blob): Promise<Blob> {
    const parts: Blob[] = [];
    let batch: string[] = [];
    let rest = '';
    let began = false;
    let ended = false;
    let short = false;

    const flush = () => {
        if (!batch.length) return;
        // The library checks and decodes each batch as a small armored file of its own.
        parts.push(new Blob([new Uint8Array(armor.decode([ARMOR_BEGIN, ...batch, ARMOR_END].join('\n')))]));
        batch = [];
    };
    const take = (raw: string) => {
        const line = raw.trim();
        if (!began) {
            if (line) began = line === ARMOR_BEGIN;
            if (line && !began) throw new Error(DAMAGED_MESSAGE);
        } else if (ended) {
            if (line) throw new Error(DAMAGED_MESSAGE);
        } else if (line === ARMOR_END) {
            ended = true;
        } else {
            // Only the last line may be shorter than a full one.
            if (short || line.length > ARMOR_COLUMNS) throw new Error(DAMAGED_MESSAGE);
            short = line.length < ARMOR_COLUMNS;
            batch.push(line);
            if (batch.length === ARMOR_BATCH_LINES) flush();
        }
    };

    const reader = file.stream().pipeThrough(new TextDecoderStream()).getReader();
    for (let chunk = await reader.read(); !chunk.done; chunk = await reader.read()) {
        const lines = (rest + chunk.value).split('\n');
        rest = lines.pop() ?? '';
        lines.forEach(take);
        // A file without line breaks is not armored text; stop before it fills the memory.
        if (rest.length > 1024) throw new Error(DAMAGED_MESSAGE);
    }
    take(rest);
    if (!ended) throw new Error(DAMAGED_MESSAGE);
    flush();
    return new Blob(parts);
}

/** Turns a text-armored file (`age -a`) into the binary form; other files are returned unchanged. */
export async function unarmor(file: Blob): Promise<Blob> {
    const start = await file.slice(0, 128).text();
    if (!start.trimStart().startsWith(ARMOR_BEGIN)) return file;
    try {
        return await decodeArmor(file);
    } catch (error) {
        if (error instanceof RangeError || (error instanceof DOMException && error.name !== 'InvalidCharacterError')) {
            throw new Error('This browser ran out of memory reading the file. Open it with the age command line tool.');
        }
        throw new Error(DAMAGED_MESSAGE);
    }
}

/** Which key a binary age file asks for, or null when it is not an age file. */
export async function lockKindOf(file: Blob): Promise<LockKind | null> {
    const start = await file.slice(0, 512).text();
    if (!start.startsWith(VERSION_LINE)) return null;
    return start.slice(VERSION_LINE.length).startsWith('-> scrypt ') ? 'passphrase' : 'identities';
}

/** Why the header could not be opened. Errors from the body are always `DAMAGED_MESSAGE`. */
export function describeOpenError(error: unknown, kind: Key['kind']): string {
    const message = error instanceof Error ? error.message : '';
    if (message.includes('no identity matched')) {
        return kind === 'passphrase'
            ? 'Wrong passphrase. Check capital letters, spaces and the keyboard language, then try again.'
            : 'None of these keys open this file. Use the secret key that matches a public key it was encrypted to.';
    }
    if (message.includes('work factor')) {
        return 'This file needs more memory than a browser allows. Open it with the age command line tool.';
    }
    return DAMAGED_MESSAGE;
}

export async function createKeyPair() {
    const identity = await generateX25519Identity();
    return { identity, recipient: await identityToRecipient(identity) };
}

/** The same layout `age-keygen` writes, so `age -d -i` reads it. */
export function keyFileText({ identity, recipient }: { identity: string; recipient: string }, created: Date): string {
    return `# created: ${created.toISOString()}\n# public key: ${recipient}\n${identity}\n`;
}

const meaningfulLines = (text: string) =>
    text
        .split('\n')
        .map((line, index) => ({ line: line.trim(), number: index + 1 }))
        .filter(({ line }) => line && !line.startsWith('#'));

/** One public key per line. `error` names the first line that is not one. */
export function parseRecipients(text: string): { recipients: string[]; error: string | null } {
    const recipients: string[] = [];
    for (const { line, number } of meaningfulLines(text)) {
        if (line.startsWith('AGE-SECRET-KEY-')) {
            return { recipients: [], error: `Line ${number} is a secret key. Paste the public key (age1…) instead.` };
        }
        try {
            new Encrypter().addRecipient(line);
        } catch {
            const ssh = line.startsWith('ssh-') ? ' SSH keys work only in the age command line tool.' : '';
            return { recipients: [], error: `Line ${number} is not an age public key (age1…).${ssh}` };
        }
        if (!recipients.includes(line)) recipients.push(line);
    }
    return { recipients, error: null };
}

/**
 * The public keys in a file: a list like `age -R` reads, or the public halves of a secret key file.
 * Empty when there are none.
 */
export async function recipientsFromFile(text: string): Promise<string[]> {
    const { recipients, error } = parseRecipients(text);
    if (!error) return recipients;
    return Promise.all(parseIdentities(text).map((identity) => identityToRecipient(identity)));
}

/** The secret keys in a pasted string or a key file. */
export function parseIdentities(text: string): string[] {
    return meaningfulLines(text)
        .map(({ line }) => line)
        .filter((line) => {
            try {
                new Decrypter().addIdentity(line);
                return line.startsWith('AGE-SECRET-KEY-');
            } catch {
                return false;
            }
        });
}
