'use client';

import type { ReactNode } from 'react';
import { CopyButton } from '@/components/shared';
import { ErrorSlip, Example, Leaf, Spread } from '@/components/tools/spread';
import { Slider } from '@/components/ui/slider';
import { HASH_ALGORITHMS, LIMITS } from '../constants';
import { useHashGenerator } from '../hooks/use-hash-generator';

const ABC_SHA256 = 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad';

/** A digest set in blocks of eight, the way it is read aloud and compared. Copying still gives the plain string. */
function Fingerprint({ hash }: { hash: string }) {
    const blocks = hash.startsWith('$') ? [hash] : (hash.match(/.{1,8}/g) ?? []);
    return (
        <output
            aria-label="Generated hash"
            className="flex flex-wrap gap-x-4 gap-y-2 font-mono text-2xl break-all text-ink"
        >
            {blocks.map((block, index) => (
                <span key={index} className="border-b-2 border-gray-300">
                    {block}
                </span>
            ))}
        </output>
    );
}

interface NumberFieldProps {
    label: string;
    value: number | undefined;
    onChange: (value: number) => void;
}

function NumberField({ label, value, onChange }: NumberFieldProps) {
    return (
        <label className="flex flex-col gap-1 font-medium text-ink">
            {label}
            <input
                type="number"
                value={Number.isFinite(value) ? value : ''}
                onChange={(event) => onChange(parseInt(event.target.value, 10))}
                className="field w-full"
            />
        </label>
    );
}

export function HashGenerate({ modes }: { modes: ReactNode }) {
    const { options, result, isGenerating, updateOption, generate } = useHashGenerator();
    const algorithm = HASH_ALGORITHMS.find((entry) => entry.id === options.algorithm);
    const cost = options.cost ?? 10;

    return (
        <Spread toolbar={modes}>
            <Leaf title="Your text" htmlFor="input-text" foot={`${options.text.length.toLocaleString()} characters`}>
                <textarea
                    id="input-text"
                    value={options.text}
                    onChange={(event) => updateOption('text', event.target.value)}
                    placeholder="Type something to hash..."
                    className="ruled min-h-32!"
                />
                <label className="flex flex-col gap-1 font-medium text-ink">
                    Algorithm
                    <select
                        value={options.algorithm}
                        onChange={(event) => {
                            const next = HASH_ALGORITHMS.find((entry) => entry.id === event.target.value);
                            if (next) updateOption('algorithm', next.id);
                        }}
                        className="field w-full"
                    >
                        {HASH_ALGORITHMS.map((entry) => (
                            <option key={entry.id} value={entry.id}>
                                {entry.name} {entry.isAsync ? '(slow)' : ''}
                            </option>
                        ))}
                    </select>
                </label>
                {options.algorithm === 'BCRYPT' && (
                    <div className="space-y-2">
                        <p className="font-medium text-ink">Cost factor: {cost}</p>
                        <Slider
                            aria-label="Cost factor"
                            min={LIMITS.bcryptCost[0]}
                            max={LIMITS.bcryptCost[1]}
                            step={1}
                            value={[cost]}
                            onValueChange={([value]) => updateOption('cost', value)}
                        />
                        <p className="text-[0.9375rem] text-gray-600">
                            {cost > 14 ? 'Very slow' : '12 is the usual choice'}. {LIMITS.bcryptCost[0]} is fast,{' '}
                            {LIMITS.bcryptCost[1]} is the most allowed here
                        </p>
                    </div>
                )}
                {options.algorithm === 'ARGON2' && (
                    <div className="grid grid-cols-2 gap-3">
                        <NumberField
                            label="Memory (KB)"
                            value={options.memory}
                            onChange={(value) => updateOption('memory', value)}
                        />
                        <NumberField
                            label="Iterations"
                            value={options.iterations}
                            onChange={(value) => updateOption('iterations', value)}
                        />
                    </div>
                )}
                {options.algorithm !== 'BCRYPT' && (
                    <label className="flex flex-col gap-1 font-medium text-ink">
                        Salt (optional)
                        <input
                            id="salt"
                            value={options.salt}
                            onChange={(event) => updateOption('salt', event.target.value)}
                            placeholder={
                                options.algorithm === 'ARGON2'
                                    ? 'At least 8 bytes, random if empty'
                                    : 'Added before the text'
                            }
                            className="field w-full"
                        />
                    </label>
                )}
                <button
                    type="button"
                    onClick={generate}
                    disabled={isGenerating || !options.text}
                    className="btn-primary self-start"
                >
                    {isGenerating ? 'Generating' : 'Generate hash'}
                </button>
            </Leaf>
            <Leaf
                title="Fingerprint"
                actions={result?.hash && !result.error && <CopyButton value={result.hash} variant="default" />}
                foot={
                    result?.hash &&
                    !result.error &&
                    `${algorithm?.name}, ${result.hash.length} characters, ${result.executionTime.toFixed(1)} ms`
                }
            >
                <p className="text-gray-600">{algorithm?.description}</p>
                {result?.error ? (
                    <ErrorSlip>{result.error}</ErrorSlip>
                ) : result?.hash ? (
                    <Fingerprint hash={result.hash} />
                ) : isGenerating ? (
                    <p role="status" className="text-gray-600">
                        Computing
                    </p>
                ) : (
                    options.algorithm === 'SHA256' && (
                        <Example from="abc" to={ABC_SHA256} onTry={() => updateOption('text', 'abc')} />
                    )
                )}
            </Leaf>
        </Spread>
    );
}
