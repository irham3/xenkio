'use client';

import { Fragment } from 'react';
import { toast } from 'sonner';
import { CopyButton } from '@/components/shared';
import { ErrorSlip, Leaf, Spread } from '@/components/tools/spread';
import { COMMON_PATTERNS, FLAG_DESCRIPTIONS, FLAG_KEYS } from '../constants';
import { useRegexTester } from '../hooks/use-regex-tester';
import { MAX_MATCHES } from '../lib/regex-utils';
import type { RegexMatch } from '../types';

// Longer replacement output is cut off in the preview; the copy button still gets all of it.
const PREVIEW_LIMIT = 100_000;
const LISTED = 50;
const MARK = 'bg-[#ffe08a] text-[#0a1a2a]';
const SAMPLE = { pattern: '\\d+', text: 'Room 12, floor 3, since 1987' };

/** The test text with every match under the highlighter. An empty match has no text, so it is marked with a bar. */
function Marked({ text, matches }: { text: string; matches: RegexMatch[] }) {
    const endOf = (match?: RegexMatch) => (match ? match.index + match.length : 0);
    return (
        <>
            {matches.map((match, i) => {
                const before = text.slice(endOf(matches[i - 1]), match.index);
                return (
                    <Fragment key={i}>
                        {before}
                        <mark className={`${MARK} ${match.match ? '' : 'border-l-2 border-[#0a1a2a]'}`}>
                            {match.match}
                        </mark>
                    </Fragment>
                );
            })}
            {text.slice(endOf(matches.at(-1)))}
        </>
    );
}

function MatchList({ matches, truncated }: { matches: RegexMatch[]; truncated: boolean }) {
    return (
        <>
            <h3 className="font-semibold text-ink">Match details</h3>
            <ol tabIndex={0} aria-label="Match details" className="max-h-72 divide-y divide-gray-200 overflow-y-auto">
                {matches.slice(0, LISTED).map((match, i) => (
                    <li key={i} className="grid grid-cols-[2rem_1fr] gap-x-2 py-2">
                        <span className="text-gray-600 tabular-nums">{i + 1}</span>
                        <div className="min-w-0">
                            <p className="font-mono break-all text-ink">{match.match || '(empty string)'}</p>
                            <p className="text-gray-600">
                                Index {match.index}, length {match.length}
                            </p>
                            {match.captures.map(({ label, value }) => (
                                <p key={label} className="break-all text-gray-600">
                                    Group {label}:{' '}
                                    {value === undefined ? (
                                        'no match'
                                    ) : (
                                        <span className="font-mono text-ink">{value}</span>
                                    )}
                                </p>
                            ))}
                        </div>
                    </li>
                ))}
            </ol>
            {matches.length > LISTED && (
                <p className="text-gray-600">
                    Showing first {LISTED} of {truncated ? `more than ${MAX_MATCHES}` : matches.length} matches
                </p>
            )}
        </>
    );
}

export function RegexTester() {
    const {
        options,
        result,
        evaluatedText,
        flagsString,
        isProcessing,
        updatePattern,
        updateTestText,
        updateReplacement,
        updateFlag,
    } = useRegexTester();
    const invalid = result && !result.isValid ? result.error : null;

    const copyPattern = async () => {
        // RegExp escapes "/" so the copied literal is valid JavaScript.
        let literal = `/${options.pattern}/${flagsString}`;
        try {
            literal = new RegExp(options.pattern, flagsString).toString();
        } catch {
            // An invalid pattern is copied as typed.
        }
        try {
            await navigator.clipboard.writeText(literal);
            toast.success('Copied to clipboard');
        } catch {
            toast.error('Failed to copy');
        }
    };

    return (
        <Spread
            toolbar={
                <div className="w-full space-y-1 py-2">
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                        <label htmlFor="regex-pattern" className="sr-only">
                            Regular expression
                        </label>
                        <span aria-hidden="true" className="font-mono text-2xl text-gray-600">
                            /
                        </span>
                        <input
                            id="regex-pattern"
                            type="text"
                            value={options.pattern}
                            onChange={(event) => updatePattern(event.target.value)}
                            placeholder="Type a pattern"
                            spellCheck={false}
                            autoComplete="off"
                            aria-invalid={Boolean(invalid)}
                            className="field min-w-0 flex-1 basis-60 font-mono text-xl!"
                        />
                        <span aria-hidden="true" className="font-mono text-2xl text-gray-600">
                            /{flagsString}
                        </span>
                        <button
                            type="button"
                            onClick={() => void copyPattern()}
                            disabled={!options.pattern}
                            className="btn-primary"
                        >
                            Copy regex
                        </button>
                    </div>
                    <fieldset className="flex flex-wrap gap-x-5">
                        <legend className="sr-only">Flags</legend>
                        {FLAG_KEYS.map((key) => {
                            const flag = FLAG_DESCRIPTIONS[key];
                            return (
                                <label
                                    key={key}
                                    title={flag.description}
                                    className="flex min-h-11 cursor-pointer items-center gap-2 text-ink"
                                >
                                    <input
                                        type="checkbox"
                                        checked={options.flags[key]}
                                        onChange={(event) => updateFlag(key, event.target.checked)}
                                        className="size-[1.125rem] shrink-0 accent-primary"
                                    />
                                    <span className="font-mono font-semibold">{flag.flag}</span>
                                    {flag.label}
                                </label>
                            );
                        })}
                    </fieldset>
                    <div className="flex flex-wrap items-center gap-x-4">
                        <span className="text-gray-600">Common patterns</span>
                        {COMMON_PATTERNS.map((common) => (
                            <button
                                key={common.name}
                                type="button"
                                title={common.description}
                                aria-pressed={options.pattern === common.pattern}
                                onClick={() => updatePattern(common.pattern)}
                                className="link-action"
                            >
                                {common.name}
                            </button>
                        ))}
                    </div>
                </div>
            }
        >
            <Leaf title="Test string" htmlFor="test-text" foot={`${options.testText.length} characters`}>
                <textarea
                    id="test-text"
                    value={options.testText}
                    onChange={(event) => updateTestText(event.target.value)}
                    placeholder="Text to test against"
                    spellCheck={false}
                    className="ruled"
                />
                <label className="flex min-h-11 cursor-pointer items-center gap-2 text-ink">
                    <input
                        type="checkbox"
                        checked={options.replacement !== null}
                        onChange={(event) => updateReplacement(event.target.checked ? '' : null)}
                        className="size-[1.125rem] shrink-0 accent-primary"
                    />
                    Preview replacement
                </label>
                {options.replacement !== null && (
                    <input
                        type="text"
                        aria-label="Replacement string"
                        value={options.replacement}
                        onChange={(event) => updateReplacement(event.target.value)}
                        placeholder="Replacement, such as $1 or $<name>"
                        spellCheck={false}
                        className="field font-mono"
                    />
                )}
            </Leaf>
            <Leaf
                title="Matches"
                actions={
                    isProcessing ? (
                        <span role="status" className="text-gray-600">
                            Running
                        </span>
                    ) : (
                        result &&
                        result.executionTime > 0 && (
                            <span className="text-gray-600">{result.executionTime.toFixed(2)} ms</span>
                        )
                    )
                }
            >
                {invalid ? (
                    <ErrorSlip>{invalid}</ErrorSlip>
                ) : !result ? (
                    <div className="flex flex-1 flex-col items-start justify-center gap-3 py-6">
                        <p className="text-gray-600">Matches are marked in your text, like this</p>
                        <p className="font-mono text-lg text-ink">
                            Room <mark className={MARK}>12</mark>, floor <mark className={MARK}>3</mark>
                        </p>
                        <button
                            type="button"
                            onClick={() => {
                                updatePattern(SAMPLE.pattern);
                                updateTestText(SAMPLE.text);
                            }}
                            className="link-action"
                        >
                            Try this example
                        </button>
                    </div>
                ) : (
                    <>
                        <p aria-live="polite" className="text-xl font-semibold text-ink">
                            {result.matchCount}
                            {result.truncated && '+'} {result.matchCount === 1 ? 'match' : 'matches'} found
                        </p>
                        {evaluatedText ? (
                            <pre
                                tabIndex={0}
                                aria-label="Marked text"
                                className="ruled min-h-24! flex-none! leading-6! break-all whitespace-pre-wrap"
                            >
                                <Marked text={evaluatedText} matches={result.matches} />
                            </pre>
                        ) : (
                            <p className="text-gray-600">Enter text to test</p>
                        )}
                        {result.replaced !== null && (
                            <>
                                <div className="flex items-center justify-between gap-3">
                                    <h3 className="font-semibold text-ink">After replacing</h3>
                                    <CopyButton value={result.replaced} />
                                </div>
                                <pre
                                    tabIndex={0}
                                    aria-label="Replacement result"
                                    className="ruled max-h-48! min-h-12! flex-none! break-all whitespace-pre-wrap"
                                >
                                    {result.replaced.slice(0, PREVIEW_LIMIT)}
                                </pre>
                            </>
                        )}
                        {result.matches.length > 0 && (
                            <MatchList matches={result.matches} truncated={result.truncated} />
                        )}
                    </>
                )}
            </Leaf>
        </Spread>
    );
}
