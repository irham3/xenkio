import { armor, Encrypter } from 'age-encryption';
import { describe, expect, it } from 'vitest';
import {
    createKeyPair,
    DAMAGED_MESSAGE,
    lockKindOf,
    parseIdentities,
    parseRecipients,
    recipientsFromFile,
    unarmor,
    type Key,
} from './age';
import { runJob, type Job, type JobEvent } from './job';

// Larger than one 64 KiB age chunk, so the stream has a middle and an end.
const plain = Uint8Array.from({ length: 200_000 }, (_, i) => i % 251);
const input = (files: Uint8Array<ArrayBuffer>[], zip = false) => ({
    name: 'out',
    files: files.map((bytes) => new Blob([bytes])),
    names: files.map(() => 'same.bin'),
    zip,
});

async function run(job: Job) {
    const events: JobEvent[] = [];
    await runJob(job, (event) => events.push(event));
    const output = events.find((event) => event.type === 'output');
    const failed = events.find((event) => event.type === 'failed');
    return {
        blob: output?.blob,
        bytes: output?.blob && new Uint8Array(await output.blob.arrayBuffer()),
        error: failed?.message,
    };
}

const open = (file: Uint8Array<ArrayBuffer>, key: Key) => run({ mode: 'decrypt', key, outputs: [input([file])] });

describe('age files', () => {
    it('round trips to several recipients and rejects an unrelated key', async () => {
        const [first, second, other] = await Promise.all([createKeyPair(), createKeyPair(), createKeyPair()]);
        const { recipients } = parseRecipients(`# team\n${first.recipient}\n${second.recipient}\n`);
        const { bytes } = await run({
            mode: 'encrypt',
            lock: { kind: 'recipients', recipients },
            outputs: [input([plain])],
        });
        expect(await lockKindOf(new Blob([bytes!]))).toBe('identities');

        for (const { identity } of [first, second]) {
            const opened = await open(bytes!, { kind: 'identities', identities: [identity] });
            expect(opened.bytes).toEqual(plain);
        }
        const denied = await open(bytes!, { kind: 'identities', identities: [other.identity] });
        expect(denied.bytes).toBeUndefined();
        expect(denied.error).toMatch(/None of these keys/);
    });

    it('explains a wrong passphrase and refuses a changed or cut file', async () => {
        // A low scrypt cost keeps the test fast; the tool keeps the library default.
        const encrypter = new Encrypter();
        encrypter.setScryptWorkFactor(10);
        encrypter.setPassphrase('right');
        const sealed = new Uint8Array(await encrypter.encrypt(plain));
        const key: Key = { kind: 'passphrase', passphrase: 'right' };

        expect((await open(sealed, key)).bytes).toEqual(plain);
        expect((await open(sealed, { kind: 'passphrase', passphrase: 'wrong' })).error).toMatch(/Wrong passphrase/);

        const tampered = sealed.slice();
        tampered[tampered.length - 100] ^= 1;
        for (const broken of [tampered, sealed.slice(0, 100_000)]) {
            const result = await open(broken, key);
            expect(result.bytes).toBeUndefined();
            expect(result.error).toBe(DAMAGED_MESSAGE);
        }
    });

    it('reads text-armored files of any size, with either line ending', async () => {
        // Over one decoding batch (about 786 KB of binary).
        const bytes = Uint8Array.from({ length: 2_000_000 }, (_, i) => i % 253);
        for (const text of [armor.encode(bytes), `\n${armor.encode(bytes).replaceAll('\n', '\r\n')}`]) {
            expect(new Uint8Array(await (await unarmor(new Blob([text]))).arrayBuffer())).toEqual(bytes);
        }
        const cut = armor.encode(bytes).slice(0, 1_000_000);
        await expect(unarmor(new Blob([cut]))).rejects.toThrow(DAMAGED_MESSAGE);
    });

    it('packs several files into one ZIP, keeping both of two equal names', async () => {
        const pair = await createKeyPair();
        const { bytes } = await run({
            mode: 'encrypt',
            lock: { kind: 'recipients', recipients: [pair.recipient] },
            outputs: [input([plain, plain], true)],
        });
        const zip = (await open(bytes!, { kind: 'identities', identities: [pair.identity] })).bytes!;
        const text = new TextDecoder('latin1').decode(zip);
        expect(text.startsWith('PK')).toBe(true);
        expect(text).toContain('same (2).bin');
    });

    it('tells public keys from secret keys', async () => {
        const pair = await createKeyPair();
        expect(parseRecipients(pair.identity).error).toMatch(/secret key/);
        expect(parseRecipients('age1nope').error).toMatch(/Line 1/);
        expect(parseIdentities(`# public key: ${pair.recipient}\n${pair.identity}`)).toEqual([pair.identity]);
        expect(await recipientsFromFile(pair.identity)).toEqual([pair.recipient]);
        expect(await recipientsFromFile('shopping list')).toEqual([]);
    });
});
