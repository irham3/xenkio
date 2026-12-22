'use client';

import { useDeferredValue, useMemo, useState } from 'react';
import { CopyButton } from '@/components/shared';
import { Choices, Example, Leaf, Spread } from '@/components/tools/spread';
import { MAX_START, transformText, type LineNumberAction, type LineNumberFormat } from '../lib/line-numbers';

const ACTIONS = [
    { value: 'add', label: 'Add numbers' },
    { value: 'remove', label: 'Remove numbers' },
] as const;

const format = (value: LineNumberFormat, sample: string, name: string) => ({
    value,
    label: (
        <>
            <span aria-hidden="true" className="font-mono">
                {sample}
            </span>
            <span className="sr-only">{name}</span>
        </>
    ),
});

const FORMATS = [
    format('decimal-dot', '1.', 'Decimal with a dot'),
    format('decimal-paren', '1)', 'Decimal with a bracket'),
    format('decimal-colon', '1:', 'Decimal with a colon'),
    format('bracketed', '[1]', 'Square brackets'),
    format('pipe', '1 |', 'Pipe'),
    format('padded-dot', '01.', 'Padded with zeros'),
    format('upper-alpha', 'A.', 'Capital letters'),
    format('lower-alpha', 'a.', 'Small letters'),
    format('upper-roman', 'I.', 'Roman numerals'),
    format('lower-roman', 'i.', 'Small Roman numerals'),
];

const EXAMPLES = {
    add: 'wash\nchop\ncook',
    remove: '1. wash\n2. chop\n3. cook',
} as const;

const lines = (count: number) => `${count.toLocaleString()} ${count === 1 ? 'line' : 'lines'}`;

export function LineNumbererTool() {
    const [input, setInput] = useState('');
    const [action, setAction] = useState<LineNumberAction>('add');
    const [numberFormat, setNumberFormat] = useState<LineNumberFormat>('decimal-dot');
    const [startAt, setStartAt] = useState('1');
    const [skipBlank, setSkipBlank] = useState(false);
    const settled = useDeferredValue(input);
    const options = useMemo(() => ({ startAt: Number(startAt), skipBlank }), [startAt, skipBlank]);
    const result = useMemo(
        () => (settled ? transformText(settled, action, numberFormat, options) : null),
        [settled, action, numberFormat, options],
    );
    const example = EXAMPLES[action];
    const adding = action === 'add';
    const characters = input.replace(/[\uD800-\uDBFF][\uDC00-\uDFFF]/g, ' ').length;

    return (
        <Spread
            toolbar={
                <>
                    <Choices
                        legend="What to do"
                        name="line-action"
                        value={action}
                        options={ACTIONS}
                        onChange={setAction}
                    />
                    {adding && (
                        <Choices
                            legend="Number format"
                            name="line-format"
                            value={numberFormat}
                            options={FORMATS}
                            onChange={setNumberFormat}
                        />
                    )}
                </>
            }
        >
            <Leaf
                title={adding ? 'Your lines' : 'Numbered lines'}
                htmlFor="line-input"
                foot={`${characters.toLocaleString()} characters`}
            >
                {adding ? (
                    <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
                        <label className="flex items-center gap-2 text-ink">
                            Start at
                            <input
                                type="number"
                                min={0}
                                max={MAX_START}
                                value={startAt}
                                onChange={(event) => setStartAt(event.target.value)}
                                className="field w-28"
                            />
                        </label>
                        <label className="flex min-h-11 cursor-pointer items-center gap-2 text-ink">
                            <input
                                type="checkbox"
                                checked={skipBlank}
                                onChange={(event) => setSkipBlank(event.target.checked)}
                                className="size-[1.125rem] shrink-0 accent-primary"
                            />
                            Skip blank lines
                        </label>
                    </div>
                ) : (
                    <p className="text-gray-600">
                        Takes off 1. 1) [1] and the like. Letters and bare numbers stay unless they run in sequence
                    </p>
                )}
                <textarea
                    id="line-input"
                    value={input}
                    onChange={(event) => setInput(event.target.value)}
                    placeholder={adding ? 'Type or paste lines' : 'Paste numbered lines or code'}
                    className="ruled"
                />
            </Leaf>
            <Leaf
                title={adding ? 'Numbered' : 'Without numbers'}
                actions={result && <CopyButton value={result.output} variant="default" />}
                foot={result && `${lines(result.changedLines)} changed out of ${lines(result.lineCount)}`}
            >
                {result ? (
                    <pre tabIndex={0} aria-label="Result" className="ruled break-words whitespace-pre-wrap">
                        {result.output}
                    </pre>
                ) : (
                    <Example
                        from={example}
                        to={transformText(example, action, numberFormat, options).output}
                        onTry={() => setInput(example)}
                    />
                )}
            </Leaf>
        </Spread>
    );
}
