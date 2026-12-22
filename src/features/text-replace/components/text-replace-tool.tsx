'use client';

import { useEffect, useMemo, useState } from 'react';
import { CopyButton } from '@/components/shared';
import { Choices, ErrorSlip, Example, Leaf, Spread } from '@/components/tools/spread';
import { countWords } from '@/features/word-counter/lib/text-stats';
import type { ReplaceRequest, ReplaceResponse } from '../lib/replace';

// A pattern with catastrophic backtracking never finishes, so the worker gets a deadline.
const TIMEOUT_MS = 5000;
// Typing restarts the job, so it waits for a short pause first.
const SETTLE_MS = 200;
const TOO_SLOW =
    'Stopped after 5 seconds. Simplify the pattern (nested quantifiers like (a+)+ are the usual cause) or use less text.';

const MODES = [
    { value: 'text', label: 'Plain text' },
    { value: 'regex', label: 'Use regex' },
] as const;

const EXAMPLE = { text: 'red hat, red coat', search: 'red', replacement: 'blue', result: 'blue hat, blue coat' };

const count = (text: string) =>
    `${text.length.toLocaleString()} characters, ${countWords(text).toLocaleString()} words`;

/** Runs the replacement in a worker as the request changes, and drops the worker when it is no longer wanted. */
function useReplacement(request: ReplaceRequest | null) {
    const [done, setDone] = useState<{ request: ReplaceRequest; response: ReplaceResponse } | null>(null);

    useEffect(() => {
        if (!request) return;
        let worker: Worker | null = null;
        let deadline = 0;
        const finish = (response: ReplaceResponse) => {
            window.clearTimeout(deadline);
            worker?.terminate();
            setDone({ request, response });
        };
        const start = window.setTimeout(() => {
            worker = new Worker(new URL('../lib/replace.worker.ts', import.meta.url));
            worker.onmessage = (event: MessageEvent<ReplaceResponse>) => finish(event.data);
            worker.onerror = () =>
                finish({ ok: false, error: 'Replace failed. The text may be too large for this browser.' });
            deadline = window.setTimeout(() => finish({ ok: false, error: TOO_SLOW }), TIMEOUT_MS);
            worker.postMessage(request);
        }, SETTLE_MS);
        return () => {
            window.clearTimeout(start);
            window.clearTimeout(deadline);
            worker?.terminate();
        };
    }, [request]);

    return {
        response: request ? done?.response : undefined,
        running: request !== null && done?.request !== request,
    };
}

export function TextReplaceTool() {
    const [input, setInput] = useState('');
    const [search, setSearch] = useState('');
    const [replacement, setReplacement] = useState('');
    const [useRegex, setUseRegex] = useState(false);
    const [caseSensitive, setCaseSensitive] = useState(true);
    const [replaceAll, setReplaceAll] = useState(true);

    const request = useMemo<ReplaceRequest | null>(
        () => (input && search ? { text: input, search, replacement, useRegex, caseSensitive, replaceAll } : null),
        [input, search, replacement, useRegex, caseSensitive, replaceAll],
    );
    const { response, running } = useReplacement(request);
    const output = response?.ok ? response.result : '';

    const tryExample = () => {
        setInput(EXAMPLE.text);
        setSearch(EXAMPLE.search);
        setReplacement(EXAMPLE.replacement);
    };

    return (
        <Spread
            toolbar={
                <>
                    <Choices
                        legend="Search as"
                        name="replace-as"
                        value={useRegex ? 'regex' : 'text'}
                        options={MODES}
                        onChange={(value) => setUseRegex(value === 'regex')}
                    />
                    <label className="flex min-h-11 cursor-pointer items-center gap-2 text-ink">
                        <input
                            type="checkbox"
                            checked={caseSensitive}
                            onChange={(event) => setCaseSensitive(event.target.checked)}
                            className="size-[1.125rem] shrink-0 accent-primary"
                        />
                        Case sensitive
                    </label>
                    <label className="flex min-h-11 cursor-pointer items-center gap-2 text-ink">
                        <input
                            type="checkbox"
                            checked={replaceAll}
                            onChange={(event) => setReplaceAll(event.target.checked)}
                            className="size-[1.125rem] shrink-0 accent-primary"
                        />
                        Replace all
                    </label>
                </>
            }
        >
            <Leaf title="Your text" htmlFor="replace-input" foot={count(input)}>
                <div className="grid gap-3 sm:grid-cols-2">
                    <label className="font-medium text-ink">
                        Search for
                        <input
                            id="search-text"
                            type="text"
                            value={search}
                            onChange={(event) => setSearch(event.target.value)}
                            spellCheck={false}
                            className="field mt-1 font-mono"
                        />
                    </label>
                    <label className="font-medium text-ink">
                        Replace with
                        <input
                            id="replace-text"
                            type="text"
                            value={replacement}
                            onChange={(event) => setReplacement(event.target.value)}
                            spellCheck={false}
                            className="field mt-1 font-mono"
                        />
                    </label>
                </div>
                {useRegex && (
                    <p className="text-gray-600">Replacement accepts $1, $&amp;, \n and \t. ^ and $ match per line</p>
                )}
                <textarea
                    id="replace-input"
                    value={input}
                    onChange={(event) => setInput(event.target.value)}
                    placeholder="Type or paste text"
                    className="ruled"
                />
            </Leaf>
            <Leaf
                title="Result"
                actions={response?.ok && !running && <CopyButton value={output} variant="default" />}
                foot={
                    <span aria-live="polite">
                        {running
                            ? 'Replacing'
                            : response?.ok &&
                              (response.count
                                  ? `${response.count.toLocaleString()} ${response.count === 1 ? 'replacement' : 'replacements'}. ${count(output)}`
                                  : 'No matches found')}
                    </span>
                }
            >
                {response && !response.ok ? (
                    <ErrorSlip>{response.error}</ErrorSlip>
                ) : response?.ok ? (
                    <pre
                        id="replace-output"
                        tabIndex={0}
                        aria-label="Result"
                        className="ruled break-words whitespace-pre-wrap"
                    >
                        {output}
                    </pre>
                ) : input || search ? (
                    <p className="text-gray-600">{input ? 'Type what to search for' : 'Add the text to search in'}</p>
                ) : (
                    <Example
                        from={`${EXAMPLE.text}\nreplace "${EXAMPLE.search}" with "${EXAMPLE.replacement}"`}
                        to={EXAMPLE.result}
                        onTry={tryExample}
                    />
                )}
            </Leaf>
        </Spread>
    );
}
