'use client';

import { useState } from 'react';
import { Choices } from '@/components/tools/spread';
import { AsymmetricPanel } from '@/features/text-encryptor/components/asymmetric-panel';
import { SymmetricPanel } from '@/features/text-encryptor/components/symmetric-panel';

type Kind = 'symmetric' | 'asymmetric';

const KINDS = [
    { value: 'symmetric', label: 'With a passphrase' },
    { value: 'asymmetric', label: 'With a key pair (PGP)' },
] as const;

export default function TextEncryptorClient() {
    const [kind, setKind] = useState<Kind>('symmetric');
    const kinds = (
        <Choices legend="How to encrypt" name="cipher-kind" value={kind} options={KINDS} onChange={setKind} />
    );

    return kind === 'symmetric' ? <SymmetricPanel kinds={kinds} /> : <AsymmetricPanel kinds={kinds} />;
}
