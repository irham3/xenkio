'use client';

import type { ReactNode } from 'react';
import { CopyButton } from '@/components/shared';
import { Leaf } from '@/components/tools/spread';

interface TextInputProps {
    value: string;
    onChange: (value: string) => void;
    disabled?: boolean;
    /** Sits under the text: the play controls. */
    children: ReactNode;
}

export function TextInput({ value, onChange, disabled, children }: TextInputProps) {
    const words = value.split(/\s+/).filter(Boolean).length;

    return (
        <Leaf
            title="Text"
            htmlFor="speech-text"
            actions={value && <CopyButton value={value} />}
            foot={`${value.length.toLocaleString()} characters, ${words.toLocaleString()} words`}
        >
            <textarea
                id="speech-text"
                aria-label="Text to speak"
                value={value}
                onChange={(e) => onChange(e.target.value)}
                placeholder="Type or paste your text"
                className="ruled font-sans! text-lg!"
                disabled={disabled}
            />
            {children}
        </Leaf>
    );
}
