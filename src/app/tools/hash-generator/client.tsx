'use client';

import { useState } from 'react';
import { Choices } from '@/components/tools/spread';
import { HashGenerate } from '@/features/hash-generator/components/hash-generate';
import { HashVerify } from '@/features/hash-generator/components/hash-verify';

type Mode = 'generate' | 'verify';

const MODES = [
    { value: 'generate', label: 'Generate' },
    { value: 'verify', label: 'Verify' },
] as const;

export default function HashGeneratorClient() {
    const [mode, setMode] = useState<Mode>('generate');
    // Each page draws its own toolbar, so the radio group needs a name per page.
    const modes = (name: string) => (
        <Choices legend="What to do" name={name} value={mode} options={MODES} onChange={setMode} />
    );

    // Both stay mounted so switching keeps what was typed.
    return (
        <>
            <div hidden={mode !== 'generate'}>
                <HashGenerate modes={modes('hash-mode-generate')} />
            </div>
            <div hidden={mode !== 'verify'}>
                <HashVerify modes={modes('hash-mode-verify')} />
            </div>
        </>
    );
}
