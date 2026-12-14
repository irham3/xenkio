import { afterEach, expect, it, vi } from 'vitest';
import { decryptAesGcm, encryptAesGcm } from '@/features/text-encryptor/utils/aes-gcm';
import { fillInsecureContextGaps } from './insecure-context';

afterEach(() => vi.unstubAllGlobals());

it('gives a page on plain HTTP a randomUUID', () => {
    const real = globalThis.crypto;
    vi.stubGlobal('crypto', { getRandomValues: real.getRandomValues.bind(real) });
    vi.stubGlobal('navigator', { clipboard: {} });

    fillInsecureContextGaps();

    expect(crypto.randomUUID()).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
});

it('opens on plain HTTP what HTTPS encrypted, and the other way round', async () => {
    const real = globalThis.crypto;
    const sealed = await encryptAesGcm('halo', 'kata sandi');

    vi.stubGlobal('crypto', { getRandomValues: real.getRandomValues.bind(real) });
    expect(await decryptAesGcm(sealed, 'kata sandi')).toBe('halo');
    const sealedOnHttp = await encryptAesGcm('dunia', 'kata sandi');

    vi.unstubAllGlobals();
    expect(await decryptAesGcm(sealedOnHttp, 'kata sandi')).toBe('dunia');
});
