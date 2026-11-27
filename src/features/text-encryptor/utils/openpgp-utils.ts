// openpgp is large, so it is only loaded when a PGP action runs.
const loadPgp = () => import('openpgp');

export type KeyType = 'ECC' | 'RSA';

export interface KeyPair {
    publicKey: string;
    privateKey: string;
}

export const generateKeyPair = async (
    keyType: KeyType,
    userId: { name: string; email: string },
    passphrase: string,
): Promise<KeyPair> => {
    const pgp = await loadPgp();
    const { publicKey, privateKey } = await pgp.generateKey({
        userIDs: [userId],
        passphrase,
        format: 'armored',
        ...(keyType === 'RSA'
            ? { type: 'rsa', rsaBits: 4096 }
            : { type: 'ecc', curve: 'curve25519Legacy' }),
    });
    return { publicKey, privateKey };
};

export const encryptWithPublicKey = async (text: string, armoredKey: string): Promise<string> => {
    const pgp = await loadPgp();
    return pgp.encrypt({
        message: await pgp.createMessage({ text }),
        encryptionKeys: await pgp.readKey({ armoredKey }),
        format: 'armored',
    });
};

export const encryptWithPassword = async (text: string, password: string): Promise<string> => {
    const pgp = await loadPgp();
    return pgp.encrypt({
        message: await pgp.createMessage({ text }),
        passwords: [password],
        format: 'armored',
    });
};

export const decryptWithPrivateKey = async (
    armoredMessage: string,
    armoredKey: string,
    passphrase: string,
): Promise<string> => {
    const pgp = await loadPgp();
    let privateKey = await pgp.readPrivateKey({ armoredKey });
    if (!privateKey.isDecrypted()) {
        if (!passphrase) throw new Error('This private key is protected. Enter its passphrase.');
        privateKey = await pgp.decryptKey({ privateKey, passphrase });
    }
    const { data } = await pgp.decrypt({
        message: await pgp.readMessage({ armoredMessage }),
        decryptionKeys: privateKey,
        format: 'utf8',
    });
    return String(data);
};

export const decryptWithPassword = async (armoredMessage: string, password: string): Promise<string> => {
    const pgp = await loadPgp();
    const { data } = await pgp.decrypt({
        message: await pgp.readMessage({ armoredMessage }),
        passwords: [password],
        format: 'utf8',
    });
    return String(data);
};
