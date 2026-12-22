'use client';

import { useEffect, useRef, useState } from 'react';
import { Check, Copy, DownloadSimple } from '@phosphor-icons/react/dist/ssr';
import { DownloadRows } from '@/components/tools/download-rows';
import { ErrorSlip, Leaf, Spread } from '@/components/tools/spread';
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
        <label className="flex min-h-11 items-center gap-2 text-ink">
            {label}
            <select value={value} onChange={(e) => onChange(e.target.value as Language)} className="field w-auto">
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
    const empty = text.trim() === '';

    return (
        <Spread
            toolbar={
                <>
                    <LanguageSelect
                        label="From"
                        value={from}
                        onChange={(language) => {
                            reset();
                            if (language === to) setTo(from);
                            setFrom(language);
                        }}
                    />
                    <button
                        type="button"
                        onClick={() => {
                            reset();
                            setFrom(to);
                            setTo(from);
                        }}
                        className="link-action"
                    >
                        Swap
                    </button>
                    <LanguageSelect
                        label="To"
                        value={to}
                        onChange={(language) => {
                            reset();
                            if (language === from) setFrom(to);
                            setTo(language);
                        }}
                    />
                </>
            }
        >
            <Leaf
                title={LANGUAGES[from]}
                htmlFor="translator-text"
                actions={
                    <button type="button" onClick={() => input.current?.click()} className="link-action">
                        Open a file
                    </button>
                }
            >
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
                <textarea
                    id="translator-text"
                    value={text}
                    // Captions are edited in their own file: a typed change would lose which line is which.
                    readOnly={source.subtitles !== null}
                    onChange={(e) => {
                        reset();
                        setText(e.target.value);
                    }}
                    aria-label="Text to translate"
                    placeholder="Type or paste, or open a .txt, .docx, .srt or .vtt file"
                    className="ruled font-sans! text-lg!"
                />
                <div className="flex flex-wrap items-center gap-3">
                    <button type="button" onClick={run} disabled={busy || empty || !model} className="btn-primary">
                        Translate
                    </button>
                    {busy && (
                        <button type="button" onClick={reset} className="btn-secondary">
                            Stop
                        </button>
                    )}
                </div>
                {model && (
                    <>
                        <label className="flex flex-col gap-1 font-medium text-ink">
                            Model
                            <select
                                value={model.downloadId}
                                onChange={(e) => {
                                    reset();
                                    setModelId(e.target.value);
                                }}
                                className="field w-full"
                            >
                                {models.map((entry) => (
                                    <option key={entry.downloadId} value={entry.downloadId}>
                                        {entry.label} ({Math.round(modelSize(entry) / 1e6)} MB)
                                    </option>
                                ))}
                            </select>
                        </label>
                        <DownloadRows ids={[model.downloadId]} compact />
                        <p className="text-[0.9375rem] text-gray-600">
                            By {model.author}, licence {model.licence}:{' '}
                            <a href={model.source} target="_blank" rel="noreferrer" className="link-action">
                                model and licence
                            </a>
                            . Converted to ONNX by Xenova.
                        </p>
                    </>
                )}
            </Leaf>
            <Leaf
                title={LANGUAGES[to]}
                actions={
                    result !== null && (
                        <>
                            <button
                                type="button"
                                onClick={() =>
                                    save(
                                        new Blob([result], { type: 'text/plain' }),
                                        `${source.name}.${to}.${extension}`,
                                    )
                                }
                                className="btn-secondary px-4"
                            >
                                <DownloadSimple aria-hidden="true" weight="bold" className="size-4" />
                                Download .{extension}
                            </button>
                            <button type="button" onClick={() => void copy(result)} className="btn-primary px-4">
                                {isCopied ? <Check weight="bold" /> : <Copy weight="bold" />}
                                {isCopied ? 'Copied' : 'Copy'}
                            </button>
                        </>
                    )
                }
            >
                {progress && (
                    <p role="status" className="text-gray-600">
                        {progress.done === 0
                            ? 'Loading the model…'
                            : `Translated ${progress.done} of ${progress.total} text segments…`}
                    </p>
                )}
                {error && <ErrorSlip>{error}</ErrorSlip>}
                {result !== null ? (
                    <pre
                        aria-label="Translation"
                        tabIndex={0}
                        className="ruled font-sans! text-lg! whitespace-pre-wrap"
                    >
                        {result}
                    </pre>
                ) : (
                    !progress &&
                    !error && (
                        <p className="text-gray-600">
                            The translation appears here. It is made on this device, after the model is downloaded once
                        </p>
                    )
                )}
            </Leaf>
        </Spread>
    );
}
