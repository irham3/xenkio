'use client';

import type { ChangeEvent } from 'react';
import { ArrowsLeftRight, UploadSimple } from '@phosphor-icons/react/dist/ssr';
import { toast } from 'sonner';
import { CopyButton } from '@/components/shared';
import { Choices, ErrorSlip, Leaf, Spread } from '@/components/tools/spread';
import { SplitDiffView } from '@/features/diff-checker/components/split-diff-view';
import { UnifiedDiffView } from '@/features/diff-checker/components/unified-diff-view';
import { DIFF_TYPES, VIEW_MODES, SAMPLE_ORIGINAL, SAMPLE_MODIFIED } from '@/features/diff-checker/constants';
import { useDiffChecker } from '@/features/diff-checker/hooks/use-diff-checker';
import { formatDiff, hasChanges } from '@/features/diff-checker/lib/diff-utils';

const UNIT_LABELS = { chars: 'characters', words: 'words', lines: 'lines' };
const UNIT_OPTIONS = DIFF_TYPES.map((type) => ({ value: type.id, label: type.name }));
const VIEW_OPTIONS = VIEW_MODES.map((mode) => ({ value: mode.id, label: mode.name }));

const SIDES = [
    { key: 'originalText', id: 'original-text', title: 'Original text', open: 'Open original file' },
    { key: 'modifiedText', id: 'modified-text', title: 'Modified text', open: 'Open modified file' },
] as const;

function OpenFileButton({ label, onLoad }: { label: string; onLoad: (text: string) => void }) {
    const handleChange = async (event: ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        event.target.value = '';
        if (!file) return;
        try {
            onLoad((await file.text()).replace(/\r\n?/g, '\n'));
        } catch {
            toast.error('Could not read the file');
        }
    };

    return (
        <label className="link-action cursor-pointer focus-within:outline-2 focus-within:outline-primary">
            <UploadSimple aria-hidden="true" weight="bold" className="size-4" />
            Open file
            <input type="file" aria-label={label} onChange={handleChange} className="sr-only" />
        </label>
    );
}

export default function DiffCheckerClient() {
    const {
        options,
        viewMode,
        result,
        error,
        isComparing,
        updateOption,
        updateDiffType,
        setViewMode,
        compare,
        swapTexts,
    } = useDiffChecker();
    const canCompare = options.originalText.length > 0 || options.modifiedText.length > 0;

    const loadSample = () => {
        updateOption('originalText', SAMPLE_ORIGINAL);
        updateOption('modifiedText', SAMPLE_MODIFIED);
    };

    const ignore = [
        { key: 'ignoreCase', label: 'Ignore case' },
        { key: 'ignoreWhitespace', label: 'Ignore whitespace' },
    ] as const;

    return (
        <Spread
            toolbar={
                <>
                    <Choices
                        legend="Comparison unit"
                        name="diff-unit"
                        value={options.diffType}
                        options={UNIT_OPTIONS}
                        onChange={updateDiffType}
                    />
                    <Choices
                        legend="View"
                        name="diff-view"
                        value={viewMode}
                        options={VIEW_OPTIONS}
                        onChange={setViewMode}
                    />
                    {ignore.map((item) => (
                        <label key={item.key} className="flex min-h-11 cursor-pointer items-center gap-2 text-ink">
                            <input
                                type="checkbox"
                                checked={options[item.key]}
                                onChange={(event) => updateOption(item.key, event.target.checked)}
                                className="size-[1.125rem] shrink-0 accent-primary"
                            />
                            {item.label}
                        </label>
                    ))}
                </>
            }
        >
            {SIDES.map((side) => (
                <Leaf
                    key={side.key}
                    title={side.title}
                    htmlFor={side.id}
                    actions={<OpenFileButton label={side.open} onLoad={(text) => updateOption(side.key, text)} />}
                    foot={`${options[side.key].length.toLocaleString()} characters, ${options[side.key].split('\n').length.toLocaleString()} lines`}
                >
                    <textarea
                        id={side.id}
                        value={options[side.key]}
                        onChange={(event) => updateOption(side.key, event.target.value)}
                        placeholder={`Paste the ${side.key === 'originalText' ? 'original' : 'modified'} text`}
                        className="ruled"
                    />
                </Leaf>
            ))}
            <section className="leaf border-t-2! border-dashed border-gray-300 bg-none! min-[54rem]:col-span-2">
                <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
                    <button
                        type="button"
                        onClick={compare}
                        disabled={isComparing || !canCompare}
                        className="btn-primary"
                    >
                        {isComparing ? 'Comparing' : 'Compare differences'}
                    </button>
                    {canCompare && (
                        <button type="button" onClick={swapTexts} className="link-action">
                            <ArrowsLeftRight aria-hidden="true" weight="bold" className="size-4" />
                            Swap texts
                        </button>
                    )}
                    <button type="button" onClick={loadSample} className="link-action">
                        Use the sample
                    </button>
                </div>

                {error && <ErrorSlip>{error}</ErrorSlip>}

                {result ? (
                    <>
                        <div className="flex flex-wrap items-center justify-between gap-3">
                            <p aria-live="polite" className="text-ink">
                                <span className="bg-[#ffe08a] px-1 text-[#0a1a2a]">
                                    {result.stats.additions} {UNIT_LABELS[result.diffType]} added
                                </span>
                                ,{' '}
                                <del className="bg-error-50 px-1 text-error-600">
                                    {result.stats.deletions} {UNIT_LABELS[result.diffType]} removed
                                </del>
                                , {result.stats.unchanged} unchanged
                                <span className="text-gray-600">, {result.executionTime.toFixed(1)} ms</span>
                            </p>
                            <CopyButton value={formatDiff(result)} label="Copy differences" />
                        </div>
                        {!hasChanges(result) ? (
                            <p className="text-gray-600">
                                {options.originalText === options.modifiedText
                                    ? 'The two texts are identical'
                                    : options.ignoreCase || options.ignoreWhitespace
                                      ? 'The texts match when the ignored differences are left out'
                                      : 'Only line endings differ'}
                            </p>
                        ) : viewMode === 'unified' ? (
                            <UnifiedDiffView changes={result.changes} />
                        ) : (
                            <SplitDiffView changes={result.changes} />
                        )}
                    </>
                ) : (
                    !canCompare && (
                        <p className="text-gray-600">
                            Changes are marked in the text, like{' '}
                            <span className="font-mono text-ink">
                                the <del className="bg-error-50 text-error-600">lazy</del>{' '}
                                <ins className="bg-[#ffe08a] text-[#0a1a2a] no-underline">sleepy</ins> dog
                            </span>
                        </p>
                    )
                )}
            </section>
        </Spread>
    );
}
