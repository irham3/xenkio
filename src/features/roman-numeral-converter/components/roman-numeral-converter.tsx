'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import { Copy } from '@phosphor-icons/react/dist/ssr';
import { fromRoman, toRoman } from '../lib/roman';

type Side = 'number' | 'roman';

export function RomanNumeralConverter() {
    // The side typed in last is the source; the other one is worked out from it.
    const [input, setInput] = useState<{ side: Side; text: string }>({ side: 'number', text: '2026' });
    const result = input.text.trim() ? (input.side === 'number' ? toRoman : fromRoman)(input.text) : null;
    const converted = result && 'value' in result ? String(result.value) : '';
    const error = result && 'error' in result ? result.error : null;

    const copy = (text: string) =>
        navigator.clipboard.writeText(text).then(
            () => toast.success('Copied'),
            () => toast.error('Could not copy. Select the value and copy it manually.'),
        );

    const field = (side: Side, label: string, placeholder: string) => {
        const value = input.side === side ? input.text : converted;
        return (
            <div className="space-y-2">
                <label htmlFor={`roman-${side}`} className="block text-sm font-semibold text-ink">
                    {label}
                </label>
                <input
                    id={`roman-${side}`}
                    className="field h-14 w-full px-4 font-mono text-xl uppercase"
                    inputMode={side === 'number' ? 'numeric' : 'text'}
                    autoComplete="off"
                    autoCapitalize="characters"
                    spellCheck={false}
                    placeholder={placeholder}
                    value={value}
                    aria-invalid={input.side === side && error !== null}
                    aria-describedby={input.side === side && error ? 'roman-error' : undefined}
                    onChange={(event) => setInput({ side, text: event.target.value })}
                />
                <button type="button" className="btn-secondary text-sm" disabled={!value} onClick={() => copy(value)}>
                    <Copy className="size-4" weight="bold" aria-hidden="true" />
                    Copy {side === 'number' ? 'number' : 'numeral'}
                </button>
            </div>
        );
    };

    return (
        <div className="panel space-y-4 p-5 lg:p-6">
            <div className="grid gap-5 sm:grid-cols-2">
                {field('number', 'Number', '1 to 3999')}
                {field('roman', 'Roman numeral', 'MMXXVI')}
            </div>
            <p id="roman-error" role="alert" className="min-h-5 text-sm font-medium text-error-600">
                {error}
            </p>
        </div>
    );
}
