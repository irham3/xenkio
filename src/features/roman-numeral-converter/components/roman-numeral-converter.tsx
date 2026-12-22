'use client';

import { useState } from 'react';
import { CopyButton } from '@/components/shared';
import { ErrorSlip } from '@/components/tools/spread';
import { Blank, Receipt, Sentence, Worksheet } from '@/components/tools/worksheet';
import { fromRoman, toRoman } from '../lib/roman';

type Side = 'number' | 'roman';

const SYMBOLS = ['I', 'V', 'X', 'L', 'C', 'D', 'M'];

/** 2026 is added up as 2000, 20 and 6, each with its own letters. */
function placeValues(value: number) {
    return [1000, 100, 10, 1].flatMap((place) => {
        const amount = Math.floor((value % (place * 10)) / place) * place;
        const roman = amount ? toRoman(String(amount)) : null;
        return roman && 'value' in roman ? [{ label: roman.value, value: amount.toLocaleString('en-US') }] : [];
    });
}

export function RomanNumeralConverter() {
    // The side typed in last is the source; the other one is worked out from it.
    const [input, setInput] = useState<{ side: Side; text: string }>({ side: 'number', text: '2026' });
    const result = input.text.trim() ? (input.side === 'number' ? toRoman : fromRoman)(input.text) : null;
    const converted = result && 'value' in result ? String(result.value) : '';
    const error = result && 'error' in result ? result.error : null;
    const number = input.side === 'number' ? input.text : converted;
    const roman = (input.side === 'roman' ? input.text : converted).toUpperCase();
    const total = converted ? Number(number) : 0;

    const blank = (side: Side, label: string, placeholder: string) => (
        <Blank
            id={`roman-${side}`}
            aria-label={label}
            inputMode={side === 'number' ? 'numeric' : 'text'}
            autoCapitalize="characters"
            spellCheck={false}
            placeholder={placeholder}
            value={input.side === side ? input.text : converted}
            aria-invalid={input.side === side && error !== null}
            aria-describedby={input.side === side && error ? 'roman-error' : undefined}
            onChange={(text) => setInput({ side, text })}
            className="uppercase"
        />
    );

    return (
        <Worksheet
            aside={
                <Receipt
                    label={total ? `${roman} adds up to` : 'The answer'}
                    value={total ? total.toLocaleString('en-US') : '?'}
                    rows={total ? placeValues(total) : []}
                />
            }
        >
            <Sentence>
                <p>
                    {blank('number', 'Number', '1 to 3999')} in Roman numerals is{' '}
                    {blank('roman', 'Roman numeral', 'MMXXVI')}
                </p>
            </Sentence>
            {error && (
                <div id="roman-error" className="mt-4">
                    <ErrorSlip>{error}</ErrorSlip>
                </div>
            )}
            <div className="mt-6 flex flex-wrap gap-3">
                <CopyButton value={converted && number} label="Copy number" />
                <CopyButton value={converted && roman} label="Copy numeral" />
            </div>
            <dl className="mt-8 flex flex-wrap gap-x-6 gap-y-3">
                {SYMBOLS.map((symbol) => {
                    const worth = fromRoman(symbol);
                    return (
                        <div key={symbol} className="text-center">
                            <dt className="font-serif text-3xl font-semibold text-ink">{symbol}</dt>
                            <dd className="text-gray-600 tabular-nums">{'value' in worth && worth.value}</dd>
                        </div>
                    );
                })}
            </dl>
        </Worksheet>
    );
}
