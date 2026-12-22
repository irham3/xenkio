'use client';

import { useDeferredValue, useMemo, useState } from 'react';
import { CopyButton } from '@/components/shared';
import { Choices, Example, Leaf, Spread } from '@/components/tools/spread';
import { countWords } from '@/features/word-counter/lib/text-stats';
import { convertCase, type CaseType } from '../lib/convert-case';

// Each label is written in the case it stands for.
const CASES: readonly { value: CaseType; label: string }[] = [
    { value: 'uppercase', label: 'UPPERCASE' },
    { value: 'lowercase', label: 'lowercase' },
    { value: 'title', label: 'Title Case' },
    { value: 'sentence', label: 'Sentence case' },
    { value: 'camel', label: 'camelCase' },
    { value: 'pascal', label: 'PascalCase' },
    { value: 'snake', label: 'snake_case' },
    { value: 'kebab', label: 'kebab-case' },
    { value: 'constant', label: 'CONSTANT_CASE' },
    { value: 'dot', label: 'dot.case' },
    { value: 'path', label: 'path/case' },
    { value: 'alternating', label: 'aLtErNaTiNg' },
    { value: 'inverse', label: 'iNVERSE cASE' },
];

const EXAMPLE = 'The quick brown fox';

const count = (text: string) =>
    `${text.length.toLocaleString()} characters, ${countWords(text).toLocaleString()} words`;

export function CaseConverterTool() {
    const [input, setInput] = useState('');
    const [chosen, setChosen] = useState<CaseType>('uppercase');
    const settled = useDeferredValue(input);
    const output = useMemo(() => convertCase(settled, chosen), [settled, chosen]);

    return (
        <Spread toolbar={<Choices legend="Case" name="case" value={chosen} options={CASES} onChange={setChosen} />}>
            <Leaf title="Your text" htmlFor="case-input" foot={count(input)}>
                <textarea
                    id="case-input"
                    value={input}
                    onChange={(event) => setInput(event.target.value)}
                    placeholder="Type or paste text"
                    className="ruled"
                />
            </Leaf>
            <Leaf
                title={CASES.find((option) => option.value === chosen)?.label ?? 'Result'}
                actions={output && <CopyButton value={output} variant="default" />}
                foot={output && count(output)}
            >
                {output ? (
                    <pre tabIndex={0} aria-label="Result" className="ruled break-words whitespace-pre-wrap">
                        {output}
                    </pre>
                ) : (
                    <Example from={EXAMPLE} to={convertCase(EXAMPLE, chosen)} onTry={() => setInput(EXAMPLE)} />
                )}
            </Leaf>
        </Spread>
    );
}
