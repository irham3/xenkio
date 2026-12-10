'use client';

import { useId, useState, type FormEvent } from 'react';
import { MagnifyingGlass, SpinnerGap } from '@phosphor-icons/react/dist/ssr';
import { toast } from 'sonner';
import { DownloadRows } from '@/components/tools/download-rows';
import { Button } from '@/components/ui/button';
import { ocrDownloadId } from '@/lib/downloads';
import { useDownloaded } from '@/lib/downloads/use-downloads';
import { Progress } from '@/components/ui/progress';
import { StepHeading } from '@/components/tools/step-heading';
import { OCR_LANGUAGES } from '@/features/pdf-to-word/utils/ocr';
import { PRESETS, parseTerms, type PresetId } from '../lib/patterns';
import type { RedactPdfApi } from '../hooks/use-redact-pdf';

const pageList = (pages: number[]) => pages.map((index) => index + 1).join(', ');

export function FindPanel({ api, onFound }: { api: RedactPdfApi; onFound: (message: string) => void }) {
    const [input, setInput] = useState('');
    const [presets, setPresets] = useState<PresetId[]>([]);
    const [wholeWord, setWholeWord] = useState(false);
    const [searching, setSearching] = useState(false);
    const [language, setLanguage] = useState(OCR_LANGUAGES[0].value);
    const ids = { terms: useId(), hint: useId(), language: useId() };
    const terms = parseTerms(input);
    const ready = terms.length > 0 || presets.length > 0;
    const languageSaved = useDownloaded(ocrDownloadId(language));

    const toggle = (id: PresetId) =>
        setPresets((current) => (current.includes(id) ? current.filter((p) => p !== id) : [...current, id]));

    const submit = async (event: FormEvent) => {
        event.preventDefault();
        if (!ready) return;
        setSearching(true);
        try {
            const count = await api.search({ terms, presets, wholeWord });
            onFound(
                count === 0
                    ? 'No new matches. Try fewer words, turn off whole words, or read scanned pages first.'
                    : `${count} ${count === 1 ? 'match' : 'matches'} found. Review them before you redact.`,
            );
        } catch (error) {
            console.error(error);
            toast.error('The search stopped on a page it could not read. Draw boxes on that page by hand.');
        } finally {
            setSearching(false);
        }
    };

    const readScans = async () => {
        try {
            await api.runOcr(language);
            onFound('Scanned pages read. Search again to find text in them.');
        } catch (error) {
            if (error instanceof DOMException && error.name === 'AbortError') {
                toast('Reading stopped. Pages read so far are kept.');
                return;
            }
            console.error(error);
            toast.error('The text reader could not start. Remove the language download and add it again.');
        }
    };

    const unread = api.scannedPages.length > 0 && api.ocr.status !== 'done';

    return (
        <section className="panel space-y-4 p-4 sm:p-5" aria-labelledby={`${ids.terms}-heading`}>
            <StepHeading step={1}>
                <span id={`${ids.terms}-heading`}>Find text to hide</span>
            </StepHeading>
            <form onSubmit={submit} className="space-y-4">
                <div className="space-y-1.5">
                    <label htmlFor={ids.terms} className="text-sm font-medium text-ink">
                        Words or phrases
                    </label>
                    <textarea
                        id={ids.terms}
                        name="terms"
                        autoComplete="off"
                        spellCheck={false}
                        value={input}
                        onChange={(event) => setInput(event.target.value)}
                        rows={2}
                        aria-describedby={ids.hint}
                        placeholder="Budi Santoso, Jl. Merdeka 10…"
                        className="field min-h-11 w-full resize-y text-sm"
                    />
                    <p id={ids.hint} className="text-xs text-gray-600">
                        Separate with commas or new lines. Case does not matter.
                    </p>
                </div>

                <fieldset className="space-y-2">
                    <legend className="text-sm font-medium text-ink">Also find</legend>
                    <div className="flex flex-wrap gap-2">
                        {PRESETS.map((preset) => (
                            <label
                                key={preset.id}
                                title={preset.hint}
                                className="flex min-h-11 cursor-pointer items-center rounded-full bg-washi-deep px-4 text-sm font-medium text-ink has-checked:bg-solid has-checked:text-white has-focus-visible:ring-2 has-focus-visible:ring-primary has-focus-visible:ring-offset-2"
                            >
                                <input
                                    type="checkbox"
                                    className="sr-only"
                                    checked={presets.includes(preset.id)}
                                    onChange={() => toggle(preset.id)}
                                />
                                {preset.label}
                                <span className="sr-only">: {preset.hint}</span>
                            </label>
                        ))}
                    </div>
                </fieldset>

                <label className="flex min-h-11 cursor-pointer items-center gap-3 text-sm text-ink">
                    <input
                        type="checkbox"
                        checked={wholeWord}
                        onChange={(event) => setWholeWord(event.target.checked)}
                        className="size-4 accent-[var(--color-solid)]"
                    />
                    Whole words only
                </label>

                <Button type="submit" variant="outline" disabled={!ready || searching} className="w-full">
                    {searching ? (
                        <SpinnerGap className="mr-2 size-4 animate-spin" weight="bold" aria-hidden="true" />
                    ) : (
                        <MagnifyingGlass className="mr-2 size-4" weight="bold" aria-hidden="true" />
                    )}
                    {searching ? 'Searching every page…' : 'Find on every page'}
                </Button>
            </form>

            {api.scannedPages.length > 0 && (
                <div className="space-y-3 border-t border-dashed border-gray-200 pt-4">
                    <p className="text-sm text-gray-700">
                        {api.scannedPages.length === 1 ? 'Page' : 'Pages'} {pageList(api.scannedPages)}{' '}
                        {api.scannedPages.length === 1 ? 'has' : 'have'} no text layer, so search cannot see{' '}
                        {api.scannedPages.length === 1 ? 'it' : 'them'} yet.
                        {unread && ' Read them with OCR first. It needs the language data below.'}
                    </p>
                    {api.ocr.status === 'running' ? (
                        <div className="space-y-2">
                            <Progress
                                role="progressbar"
                                aria-label="Reading scanned pages"
                                aria-valuemin={0}
                                aria-valuemax={api.ocr.total}
                                aria-valuenow={api.ocr.done}
                                value={(api.ocr.done / Math.max(1, api.ocr.total)) * 100}
                            />
                            <div className="flex items-center justify-between gap-3">
                                <span className="font-mono text-xs text-gray-600">
                                    {api.ocr.done} / {api.ocr.total}
                                </span>
                                <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    className="min-h-11"
                                    onClick={api.cancel}
                                >
                                    Cancel
                                </Button>
                            </div>
                        </div>
                    ) : unread ? (
                        <div className="flex flex-wrap items-end gap-2">
                            <div className="min-w-0 flex-1 space-y-1.5">
                                <label htmlFor={ids.language} className="text-sm font-medium text-ink">
                                    Language
                                </label>
                                <select
                                    id={ids.language}
                                    value={language}
                                    onChange={(event) => setLanguage(event.target.value)}
                                    className="field min-h-11 w-full text-sm"
                                >
                                    {OCR_LANGUAGES.map((option) => (
                                        <option key={option.value} value={option.value}>
                                            {option.label}
                                        </option>
                                    ))}
                                </select>
                            </div>
                            <Button
                                type="button"
                                variant="outline"
                                disabled={!languageSaved}
                                onClick={() => void readScans()}
                            >
                                Read scanned pages
                            </Button>
                            <DownloadRows ids={[ocrDownloadId(language)]} compact className="basis-full" />
                        </div>
                    ) : (
                        <p className="text-sm text-gray-700">Scanned pages are read. Search now covers them.</p>
                    )}
                </div>
            )}
        </section>
    );
}
