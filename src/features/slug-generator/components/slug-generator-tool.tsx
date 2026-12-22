'use client';

import { useDeferredValue, useMemo, useState } from 'react';
import { CopyButton } from '@/components/shared';
import { Choices, Example, Leaf, Spread } from '@/components/tools/spread';
import { countWords } from '@/features/word-counter/lib/text-stats';
import { generateSlug, type SeparatorType } from '../lib/slugify';

const SEPARATOR_OPTIONS: readonly { value: SeparatorType; label: string }[] = [
    { value: 'hyphen', label: 'Hyphen (-)' },
    { value: 'underscore', label: 'Underscore (_)' },
    { value: 'dot', label: 'Dot (.)' },
];

const EXAMPLE = '10 Tips for Crème Brûlée!';

export function SlugGeneratorTool() {
    const [input, setInput] = useState('');
    const [separator, setSeparator] = useState<SeparatorType>('hyphen');
    const [lowercase, setLowercase] = useState(true);
    const [maxLength, setMaxLength] = useState(0);
    const settled = useDeferredValue(input);
    const output = useMemo(
        () => generateSlug(settled, separator, maxLength, lowercase),
        [settled, separator, maxLength, lowercase],
    );

    return (
        <Spread
            toolbar={
                <>
                    <Choices
                        legend="Separator"
                        name="slug-separator"
                        value={separator}
                        options={SEPARATOR_OPTIONS}
                        onChange={setSeparator}
                    />
                    <label className="flex min-h-11 cursor-pointer items-center gap-2 text-ink">
                        <input
                            type="checkbox"
                            checked={lowercase}
                            onChange={(event) => setLowercase(event.target.checked)}
                            className="size-[1.125rem] shrink-0 accent-primary"
                        />
                        Lowercase
                    </label>
                </>
            }
        >
            <Leaf
                title="Title or text"
                htmlFor="slug-input"
                foot={`${input.length.toLocaleString()} characters, ${countWords(input).toLocaleString()} words`}
            >
                <label className="flex flex-wrap items-center gap-2 text-ink">
                    Max length
                    <input
                        type="number"
                        min={0}
                        max={500}
                        value={maxLength}
                        onChange={(event) => setMaxLength(Math.max(0, parseInt(event.target.value) || 0))}
                        className="field w-28"
                    />
                    <span className="text-gray-600">0 means no limit</span>
                </label>
                <textarea
                    id="slug-input"
                    value={input}
                    onChange={(event) => setInput(event.target.value)}
                    placeholder="Type or paste a title"
                    className="ruled"
                />
            </Leaf>
            <Leaf
                title="In the address"
                actions={output && <CopyButton value={output} variant="default" />}
                foot={output && `${output.length.toLocaleString()} characters`}
            >
                {output ? (
                    <div className="flex flex-1 flex-col justify-center py-4">
                        <p aria-hidden="true" className="font-mono text-gray-600">
                            yoursite.com/blog/
                        </p>
                        <output
                            id="slug-output"
                            className="block max-h-96 overflow-auto font-mono text-2xl leading-snug font-semibold break-all text-ink"
                        >
                            {output}
                        </output>
                    </div>
                ) : input.trim() ? (
                    <p className="text-gray-600">No letters or numbers to build a slug from</p>
                ) : (
                    <Example
                        from={EXAMPLE}
                        to={generateSlug(EXAMPLE, separator, maxLength, lowercase)}
                        onTry={() => setInput(EXAMPLE)}
                    />
                )}
            </Leaf>
        </Spread>
    );
}
