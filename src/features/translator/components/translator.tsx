'use client';

import { useEffect, useRef, useState } from 'react';
import { Check, Copy, DownloadSimple, FileArrowUp } from '@phosphor-icons/react/dist/ssr';
import { DownloadRows } from '@/components/tools/download-rows';
import { toSrt, toVtt } from '@/features/speech-to-text/lib/subtitles';
import { parseSubtitles, type Cue } from '@/features/subtitle-burn-in/lib/cues';
import { useClipboard } from '@/hooks/use-clipboard';
import { save } from '@/lib/batch-download';
import { useLeaveGuard } from '@/lib/leave-guard';
import { translate } from '../lib/client';
import { docxText } from '../lib/docx';
import { cueTexts, fillPlan, planText, translatedCues } from '../lib/text';
import { LANGUAGES, modelSize, modelsFor, type Language } from '../models';

const languages = Object.entries(LANGUAGES) as [Language, string][];

interface Source {
    name: string;
    /** Set for a subtitle file, whose captions keep their times. */
    subtitles: { format: 'srt' | 'vtt'; cues: Cue[] } | null;
}

const TYPED: Source = { name: 'text', subtitles: null };

function LanguageSelect({
    label,
    value,
    onChange,
}: {
    label: string;
    value: Language;
    onChange: (language: Language) => void;
}) {
    return (
        <label className="text-sm text-gray-600">
            {label}{' '}
            <select value={value} onChange={(e) => onChange(e.target.value as Language)} className="field ml-1 text-sm">
                {languages.map(([code, name]) => (
                    <option key={code} value={code}>
                        {name}
                    </option>
                ))}
            </select>
        </label>
    );
}

export function Translator() {
    const [from, setFrom] = useState<Language>('id');
    const [to, setTo] = useState<Language>('en');
    const [modelId, setModelId] = useState('');
    const [source, setSource] = useState<Source>(TYPED);
    const [text, setText] = useState('');
    const [result, setResult] = useState<string | null>(null);
    const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
    const [error, setError] = useState<string | null>(null);
    const job = useRef<AbortController | null>(null);
    const input = useRef<HTMLInputElement>(null);
    const { isCopied, copy } = useClipboard();

    const models = modelsFor(from, to);
    const model = models.find((entry) => entry.downloadId === modelId) ?? models[0];
    const busy = progress !== null;

    /** Drops the running translation and its result: they no longer match the form. */
    const reset = () => {
        job.current?.abort();
        job.current = null;
        setProgress(null);
        setResult(null);
        setError(null);
    };
    useEffect(() => () => job.current?.abort(), []);
    useLeaveGuard(busy, reset);

    const open = async (file: File) => {
        reset();
        const extension = file.name.split('.').pop()?.toLowerCase();
        const name = file.name.replace(/\.[^.]+$/, '');
        try {
            if (extension === 'srt' || extension === 'vtt') {
                const cues = parseSubtitles(await file.text());
                if (cues.length === 0) throw new Error('No captions were found in this file.');
                setSource({ name, subtitles: { format: extension, cues } });
                setText(cueTexts(cues).join('\n'));
            } else {
                setSource({ name, subtitles: null });
                setText(extension === 'docx' ? await docxText(file) : await file.text());
            }
        } catch (failure) {
            setError(failure instanceof Error ? failure.message : 'The file could not be read.');
        }
    };

    const run = async () => {
        if (!model) return;
        reset();
        const controller = new AbortController();
        job.current = controller;
        const { subtitles } = source;
        const inputs = subtitles ? cueTexts(subtitles.cues) : [text];
        const plans = inputs.map((input) => planText(input, from));
        const sentences = plans.flatMap((plan) => plan.sentences);
        setProgress({ done: 0, total: sentences.length });
        try {
            const translated = await translate(model, from, to, sentences, controller.signal, (done) =>
                setProgress({ done, total: sentences.length }),
            );
            let offset = 0;
            const results = plans.map((plan) => {
                const start = offset;
                offset += plan.sentences.length;
                return fillPlan(plan, translated.slice(start, offset));
            });
            if (!subtitles) setResult(results[0]);
            else {
                const cues = translatedCues(subtitles.cues, results);
                setResult(subtitles.format === 'srt' ? toSrt(cues) : toVtt(cues));
            }
        } catch (failure) {
            if (controller.signal.aborted) return;
            setError(failure instanceof Error ? failure.message : 'The translation failed.');
        } finally {
            if (job.current === controller) setProgress(null);
        }
    };

    const extension = source.subtitles?.format ?? 'txt';

    return (
        <div className="w-full space-y-4">
            <div className="flex flex-wrap items-center gap-4">
                <LanguageSelect
                    label="From"
                    value={from}
                    onChange={(language) => {
                        reset();
                        if (language === to) setTo(from);
                        setFrom(language);
                    }}
                />
                <LanguageSelect
                    label="To"
                    value={to}
                    onChange={(language) => {
                        reset();
                        if (language === from) setFrom(to);
                        setTo(language);
                    }}
                />
                <button
                    type="button"
                    onClick={() => {
                        reset();
                        setFrom(to);
                        setTo(from);
                    }}
                    className="btn-secondary"
                >
                    Swap
                </button>
            </div>

            {model && (
                <>
                    <label className="block text-sm text-gray-600">
                        Model{' '}
                        <select
                            value={model.downloadId}
                            onChange={(e) => {
                                reset();
                                setModelId(e.target.value);
                            }}
                            className="field ml-1 text-sm"
                        >
                            {models.map((entry) => (
                                <option key={entry.downloadId} value={entry.downloadId}>
                                    {entry.label} ({Math.round(modelSize(entry) / 1e6)} MB)
                                </option>
                            ))}
                        </select>
                    </label>
                    <p className="text-sm text-gray-600">
                        By {model.author}, licence {model.licence}:{' '}
                        <a href={model.source} target="_blank" rel="noreferrer" className="text-brand underline">
                            model and licence
                        </a>
                        . Converted to ONNX by Xenova.
                    </p>
                    <DownloadRows ids={[model.downloadId]} compact />
                </>
            )}

            <textarea
                value={text}
                // Captions are edited in their own file: a typed change would lose which line is which.
                readOnly={source.subtitles !== null}
                onChange={(e) => {
                    reset();
                    setText(e.target.value);
                }}
                aria-label="Text to translate"
                placeholder="Type or paste, or open a .txt, .docx, .srt or .vtt file"
                rows={8}
                className="field w-full text-sm"
            />

            <div className="flex flex-wrap gap-3">
                <button type="button" onClick={run} disabled={busy || text.trim() === ''} className="btn-primary">
                    Translate
                </button>
                {busy && (
                    <button type="button" onClick={reset} className="btn-secondary">
                        Stop
                    </button>
                )}
                <button type="button" onClick={() => input.current?.click()} className="btn-secondary">
                    <FileArrowUp weight="bold" /> Open a file
                </button>
                {text && (
                    <button
                        type="button"
                        onClick={() => {
                            reset();
                            setSource(TYPED);
                            setText('');
                        }}
                        className="btn-secondary"
                    >
                        Clear
                    </button>
                )}
                <input
                    ref={input}
                    type="file"
                    accept=".txt,.docx,.srt,.vtt"
                    className="hidden"
                    aria-label="File to translate"
                    onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) void open(file);
                        e.target.value = '';
                    }}
                />
            </div>

            {progress && (
                <p role="status" className="text-sm text-gray-600">
                    {progress.done === 0
                        ? 'Loading the model…'
                        : `Translated ${progress.done} of ${progress.total} text segments…`}
                </p>
            )}
            {error && (
                <p role="alert" className="text-sm text-error-600">
                    {error}
                </p>
            )}

            {result !== null && (
                <>
                    <pre
                        aria-label="Translation"
                        className="max-h-96 overflow-auto rounded-xl border border-gray-200 bg-gray-50 p-4 font-sans text-sm whitespace-pre-wrap text-ink"
                    >
                        {result}
                    </pre>
                    <div className="flex flex-wrap gap-3">
                        <button type="button" onClick={() => void copy(result)} className="btn-primary">
                            {isCopied ? <Check weight="bold" /> : <Copy weight="bold" />}
                            {isCopied ? 'Copied' : 'Copy'}
                        </button>
                        <button
                            type="button"
                            onClick={() =>
                                save(new Blob([result], { type: 'text/plain' }), `${source.name}.${to}.${extension}`)
                            }
                            className="btn-secondary"
                        >
                            <DownloadSimple weight="bold" /> Download .{extension}
                        </button>
                    </div>
                </>
            )}
        </div>
    );
}
