'use client';

import { useDeferredValue, useMemo, useState } from 'react';
import { CopyButton } from '@/components/shared';
import { Choices, Leaf, Spread } from '@/components/tools/spread';
import { cn } from '@/lib/utils';
import {
    MAX_ANALYZED_CODE_POINTS,
    analyzeText,
    formatHexBytes,
    getCodePointsList,
    getDisplayChar,
} from '../lib/unicode-utils';
import type { CharInfo, UnicodeAnalysis } from '../types';

type View = 'characters' | 'normalization' | 'codepoints';

const VIEWS = [
    { value: 'characters', label: 'Characters' },
    { value: 'normalization', label: 'Normalization' },
    { value: 'codepoints', label: 'Code points' },
] as const;

const CATEGORY_LABELS: Record<string, string> = {
    letter: 'Letter',
    number: 'Number',
    punctuation: 'Punctuation',
    symbol: 'Symbol',
    separator: 'Separator',
    control: 'Control',
    other: 'Other',
};

const SAMPLE_TEXTS = [
    { label: 'Emoji', value: 'Hello 👋 World! 🌍✨' },
    { label: 'Arabic', value: 'مرحبا بالعالم' },
    { label: 'Japanese', value: 'こんにちは世界' },
    { label: 'Invisible', value: 'A\u200BB\u200CC\u200DD' },
    { label: 'Mixed', value: 'café résumé naïve' },
];

const TILE_PAGE_SIZE = 500;
// Rendering the full lists would lock up the page; copy buttons still get everything.
const PREVIEW_CODE_POINTS = 2000;
const MARKED = 'bg-[#ffe08a] text-[#0a1a2a]';

function CharDetails({ info }: { info: CharInfo }) {
    const rows = [
        ['Position', String(info.index + 1)],
        ['Code point', `${info.codePointHex} (dec: ${info.codePoint})`],
        ['Category', `${info.category} (${info.categoryCode})`],
        ['Block', info.block],
        ['ASCII', info.isASCII ? 'Yes' : 'No'],
        ['UTF-8', `${formatHexBytes(info.utf8Bytes)} (${info.utf8Bytes.length}B)`],
        [
            'UTF-16',
            `${info.utf16Units.map((unit) => unit.toString(16).toUpperCase().padStart(4, '0')).join(' ')} (${info.utf16Units.length * 2}B)`,
        ],
        ...(info.specialNote ? [['Special note', info.specialNote]] : []),
    ];
    return (
        <dl aria-live="polite" className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1">
            {rows.map(([label, value]) => (
                <div key={label} className="contents">
                    <dt className="text-gray-600">{label}</dt>
                    <dd className="font-mono break-all text-ink">{value}</dd>
                </div>
            ))}
        </dl>
    );
}

/** Each code point as a piece of type, with its number underneath. Invisible ones are marked. */
function Characters({ analysis }: { analysis: UnicodeAnalysis }) {
    const [search, setSearch] = useState('');
    const [limit, setLimit] = useState(TILE_PAGE_SIZE);
    const [picked, setPicked] = useState<number | null>(null);

    const filtered = useMemo(() => {
        if (!search) return analysis.chars;
        // A single character searches for that exact character.
        if ([...search].length === 1) return analysis.chars.filter((c) => c.char === search);
        const query = search.toLowerCase();
        return analysis.chars.filter((c) =>
            [c.codePointHex, c.category, c.block, c.specialNote].some((part) => part.toLowerCase().includes(query)),
        );
    }, [analysis, search]);
    const chosen = picked === null ? undefined : analysis.chars[picked];

    return (
        <>
            <input
                type="text"
                aria-label="Filter characters"
                value={search}
                onChange={(event) => {
                    setSearch(event.target.value);
                    setLimit(TILE_PAGE_SIZE);
                }}
                placeholder="Filter by code point, category or block"
                className="field"
            />
            {chosen ? <CharDetails info={chosen} /> : <p className="text-gray-600">Pick a character for its details</p>}
            {filtered.length === 0 ? (
                <p className="text-gray-600">No characters match your filter</p>
            ) : (
                <ul className="flex max-h-[32rem] flex-wrap content-start gap-x-1 gap-y-3 overflow-auto p-1">
                    {filtered.slice(0, limit).map((info) => {
                        const display = getDisplayChar(info.char);
                        return (
                            <li key={info.index}>
                                <button
                                    type="button"
                                    aria-pressed={picked === info.index}
                                    aria-label={`${display.text} ${info.codePointHex}${info.isSpecial ? ', special character' : ''}`}
                                    onClick={() => setPicked(picked === info.index ? null : info.index)}
                                    className="group flex min-h-11 min-w-16 flex-col items-center gap-1 px-1"
                                >
                                    <span
                                        className={cn(
                                            'flex h-12 min-w-11 items-center justify-center border-b-2 border-gray-300 px-1 font-mono group-aria-pressed:border-primary group-aria-pressed:bg-washi-deep',
                                            display.isPlaceholder ? 'text-[0.9375rem]' : 'text-3xl',
                                            info.isSpecial ? MARKED : 'text-ink',
                                        )}
                                    >
                                        {display.text}
                                    </span>
                                    <span className="font-mono text-xs text-gray-600">{info.codePointHex}</span>
                                </button>
                            </li>
                        );
                    })}
                </ul>
            )}
            {filtered.length > limit && (
                <button
                    type="button"
                    onClick={() => setLimit(limit + TILE_PAGE_SIZE)}
                    className="link-action self-start"
                >
                    Show more ({limit.toLocaleString()} of {filtered.length.toLocaleString()} shown)
                </button>
            )}
        </>
    );
}

function Normalization({ analysis }: { analysis: UnicodeAnalysis }) {
    return (
        <ul className="space-y-5">
            {analysis.normalizations.map((form) => (
                <li key={form.form} className="space-y-1">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                        <h3 className="font-semibold text-ink">
                            {form.label}
                            <span className={cn('ml-3 px-2 font-normal', form.changed ? MARKED : 'text-gray-600')}>
                                {form.changed ? 'Changed' : 'Same'}
                            </span>
                        </h3>
                        <CopyButton value={form.result} label={`Copy ${form.label}`} />
                    </div>
                    <p className="text-gray-600">{form.description}</p>
                    <p className="font-mono break-all text-ink">
                        {form.result.length > PREVIEW_CODE_POINTS
                            ? `${form.result.slice(0, PREVIEW_CODE_POINTS)}…`
                            : form.result}
                    </p>
                    <p className="font-mono break-all text-gray-600">
                        {form.codePoints.slice(0, 30).join(' ')}
                        {form.codePoints.length > 30 && ` … +${form.codePoints.length - 30} more`}
                    </p>
                    <p className="text-gray-600">
                        {form.codePoints.length} {form.codePoints.length === 1 ? 'code point' : 'code points'}
                    </p>
                </li>
            ))}
        </ul>
    );
}

function CodePointLists({ analysis }: { analysis: UnicodeAnalysis }) {
    const preview = analysis.chars.slice(0, PREVIEW_CODE_POINTS);
    const decimal = (chars: CharInfo[]) => chars.map((c) => c.codePoint).join(' ');
    const lists = [
        ...[
            { label: 'Space-separated', separator: ' ' },
            { label: 'Comma-separated', separator: ', ' },
            { label: 'One per line', separator: '\n' },
        ].map(({ label, separator }) => ({
            label,
            value: getCodePointsList(analysis.chars, separator),
            shown: getCodePointsList(preview, separator),
        })),
        { label: 'Decimal values', value: decimal(analysis.chars), shown: decimal(preview) },
    ];

    return (
        <ul className="space-y-5">
            {lists.map((list) => (
                <li key={list.label} className="space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                        <h3 className="font-semibold text-ink">{list.label}</h3>
                        <CopyButton value={list.value} />
                    </div>
                    <pre
                        tabIndex={0}
                        aria-label={list.label}
                        className="ruled max-h-36! min-h-0! break-all whitespace-pre-wrap"
                    >
                        {list.shown}
                        {analysis.chars.length > PREVIEW_CODE_POINTS && ' …'}
                    </pre>
                </li>
            ))}
        </ul>
    );
}

function Totals({ analysis }: { analysis: UnicodeAnalysis }) {
    const { stats } = analysis;
    const rows = [
        ['Code points', stats.totalCodePoints],
        ['Graphemes (as displayed)', stats.graphemeCount],
        ['Unique code points', stats.uniqueCodePoints],
        ['ASCII', stats.asciiCount],
        ['Non-ASCII', stats.nonAsciiCount],
        ['Special or invisible', stats.specialCount],
        ['UTF-8 bytes', stats.utf8ByteCount],
        ['UTF-16 bytes', stats.utf16ByteCount],
    ] as const;

    return (
        <>
            {stats.specialCount > 0 && (
                <p className={cn('-rotate-[0.6deg] px-4 py-2 font-medium', MARKED)}>
                    {stats.specialCount} special or invisible {stats.specialCount === 1 ? 'character' : 'characters'}.
                    These may affect display, parsing or security.
                </p>
            )}
            {!analysis.isAlreadyNFC && <p className="text-ink">The text is not in NFC form, see Normalization</p>}
            <dl className="grid grid-cols-[1fr_auto] gap-x-6 gap-y-1">
                {rows.map(([label, value]) => (
                    <div key={label} className="contents">
                        <dt className="text-gray-600">{label}</dt>
                        <dd className="text-right font-semibold text-ink tabular-nums">{value.toLocaleString()}</dd>
                    </div>
                ))}
                <dt className="text-gray-600">NFC</dt>
                <dd className="text-right font-semibold text-ink">
                    {analysis.isAlreadyNFC ? 'Normalized' : 'Not NFC'}
                </dd>
            </dl>
            <ul aria-label="Character categories" className="space-y-1">
                {Object.entries(stats.byCategory)
                    .sort((a, b) => b[1] - a[1])
                    .map(([group, count]) => {
                        const percent = (count / stats.totalCodePoints) * 100;
                        return (
                            <li key={group} className="grid grid-cols-[7rem_1fr_8rem] items-center gap-3">
                                <span className="text-ink">{CATEGORY_LABELS[group]}</span>
                                <span aria-hidden="true">
                                    <span
                                        className="block h-3 bg-[#ffe08a]"
                                        style={{ width: `${Math.max(percent, 0.5)}%` }}
                                    />
                                </span>
                                <span className="text-right text-gray-600 tabular-nums">
                                    {count} ({percent.toFixed(1)}%)
                                </span>
                            </li>
                        );
                    })}
            </ul>
        </>
    );
}

export function UnicodeAnalyzerTool() {
    const [text, setText] = useState('');
    const [view, setView] = useState<View>('characters');
    const deferredText = useDeferredValue(text);
    const analysis = useMemo(() => (deferredText ? analyzeText(deferredText) : null), [deferredText]);

    return (
        <Spread toolbar={<Choices legend="View" name="unicode-view" value={view} options={VIEWS} onChange={setView} />}>
            <Leaf
                title="Your text"
                htmlFor="unicode-input"
                foot={
                    analysis?.truncated &&
                    `Only the first ${MAX_ANALYZED_CODE_POINTS.toLocaleString()} code points are analyzed. Split longer text to inspect the rest.`
                }
            >
                <textarea
                    id="unicode-input"
                    value={text}
                    onChange={(event) => setText(event.target.value)}
                    placeholder="Type or paste any text"
                    className="ruled max-h-48! min-h-24! flex-none! text-lg!"
                />
                <div className="flex flex-wrap items-center gap-x-4">
                    <span className="text-gray-600">Try</span>
                    {SAMPLE_TEXTS.map((sample) => (
                        <button
                            key={sample.label}
                            type="button"
                            onClick={() => setText(sample.value)}
                            className="link-action"
                        >
                            {sample.label}
                        </button>
                    ))}
                </div>
                {analysis && <Totals analysis={analysis} />}
            </Leaf>
            <Leaf title={VIEWS.find((option) => option.value === view)?.label ?? 'Characters'}>
                {!analysis ? (
                    <div className="flex flex-1 flex-col justify-center gap-3 py-6">
                        <p className="text-gray-600">Every character laid out with its number, hidden ones marked</p>
                        <p aria-hidden="true" className="flex gap-4 font-mono">
                            {[
                                ['A', 'U+0041'],
                                ['ZWSP', 'U+200B'],
                                ['é', 'U+00E9'],
                            ].map(([char, code]) => (
                                <span key={code} className="flex flex-col items-center gap-1">
                                    <span
                                        className={cn(
                                            'flex h-12 items-center border-b-2 border-gray-300 px-1',
                                            char === 'ZWSP' ? MARKED : 'text-3xl text-ink',
                                        )}
                                    >
                                        {char}
                                    </span>
                                    <span className="text-xs text-gray-600">{code}</span>
                                </span>
                            ))}
                        </p>
                    </div>
                ) : view === 'characters' ? (
                    <Characters analysis={analysis} />
                ) : view === 'normalization' ? (
                    <Normalization analysis={analysis} />
                ) : (
                    <CodePointLists analysis={analysis} />
                )}
            </Leaf>
        </Spread>
    );
}
