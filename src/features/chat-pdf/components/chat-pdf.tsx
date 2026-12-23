'use client';

import { AddFiles, StartSheet } from '@/components/tools/start-sheet';
import { useDropzone } from '@/lib/file-drop';
import { toast } from 'sonner';
import { ChatPdfScene } from './chat-pdf-scene';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { DownloadRows } from '@/components/tools/download-rows';
import { ErrorSlip } from '@/components/tools/spread';
import { BUILTIN_AI_POLICY } from '@/data/credits';
import { useBuiltinAI } from '@/features/meeting-notes/hooks/use-builtin-ai';
import { summaryModels, type ModelOption } from '@/features/meeting-notes/lib/models';
import { detectDevice } from '@/lib/downloads/device';
import { useChat, type Turn } from '../hooks/use-chat';
import { EMBEDDERS } from '../models';
import { PageView } from './page-view';

const LABELS: Record<string, string> = { 'qwen3-0.6b': 'Qwen3 0.6B, exact quotes', 'qwen3-4b': 'Qwen3 4B, best' };

function Answer({ turn, onPage }: { turn: Turn; onPage: (page: number) => void }) {
    return (
        <li className="space-y-3 py-4">
            <p className="font-medium text-ink">{turn.question}</p>
            {turn.matches.length === 0 && turn.done ? (
                <p className="text-gray-600">Not found in this PDF.</p>
            ) : (
                <>
                    {turn.answer && <p className="whitespace-pre-wrap text-ink">{turn.answer}</p>}
                    <ul className="space-y-2" aria-label="Sources">
                        {turn.matches.map((match) => (
                            <li key={`${match.page}-${match.text}`} className="text-gray-600">
                                <button type="button" onClick={() => onPage(match.page)} className="link-action">
                                    Page {match.page}
                                </button>
                                {turn.answer !== match.text && (
                                    <blockquote className="mt-1 line-clamp-4">“{match.text}”</blockquote>
                                )}
                            </li>
                        ))}
                    </ul>
                </>
            )}
        </li>
    );
}

export function ChatPdf() {
    const { file, scanned, turns, status, error, open, ask, stop } = useChat();
    const [embedderId, setEmbedderId] = useState(EMBEDDERS[0].id);
    const [writerId, setWriterId] = useState('none');
    const [models, setModels] = useState<ModelOption[]>([]);
    const [question, setQuestion] = useState('');
    const [page, setPage] = useState<number | null>(null);
    const builtin = useBuiltinAI('en');

    useEffect(() => {
        void detectDevice().then(({ gpu, f16 }) =>
            setModels(summaryModels({ webgpu: gpu, f16 }).filter((m) => m.supported)),
        );
    }, []);

    const embedder = EMBEDDERS.find((entry) => entry.id === embedderId) ?? EMBEDDERS[0];
    const chrome = builtin.availability === 'available';
    const choices = [
        ...(chrome ? [{ value: 'builtin', label: 'Chrome built-in AI (no download here)' }] : []),
        ...models.map((model) => ({ value: model.id, label: LABELS[model.id] ?? model.label })),
        { value: 'none', label: 'Show matching passages' },
    ];
    const chosen = choices.some((choice) => choice.value === writerId) ? writerId : 'none';
    const model = models.find((entry) => entry.id === chosen) ?? null;
    const writer = chosen === 'builtin' ? 'builtin' : model;
    const ready = file !== null && !scanned && status === null;

    const openPicked = (files: File[]) => {
        if (!files[0]) return;
        setPage(null);
        void open(files[0]);
    };
    const dropzone = useDropzone({
        onDrop: openPicked,
        accept: { 'application/pdf': ['.pdf'] },
        multiple: false,
        onDropRejected: () => toast.error('Please choose one PDF file.'),
    });

    const settings = (
        <div className="space-y-4">
            <label className="block space-y-2 font-medium text-ink">
                <span className="block">The PDF is in</span>
                <select
                    value={embedderId}
                    disabled={status !== null}
                    onChange={(e) => setEmbedderId(e.target.value as typeof embedderId)}
                    className="field w-full font-normal"
                >
                    {EMBEDDERS.map((entry) => (
                        <option key={entry.id} value={entry.id}>
                            {entry.label}
                        </option>
                    ))}
                </select>
            </label>
            <label className="block space-y-2 font-medium text-ink">
                <span className="block">Result</span>
                <select
                    value={chosen}
                    disabled={status !== null}
                    onChange={(e) => setWriterId(e.target.value)}
                    className="field w-full font-normal"
                >
                    {choices.map((choice) => (
                        <option key={choice.value} value={choice.value}>
                            {choice.label}
                        </option>
                    ))}
                </select>
            </label>
            <p className="text-gray-600">
                {chosen === 'none'
                    ? 'Search shows passages and page numbers. Choose a model to narrow down the answer.'
                    : chosen === 'qwen3-0.6b'
                      ? 'This model selects sentences in the original language. Check the surrounding passage for context.'
                      : 'Generated answers can contain mistakes. Check the quotes and page numbers below each answer.'}
            </p>
            {chosen === 'builtin' && (
                <p className="text-[0.9375rem] text-gray-600">
                    Gemini Nano is Google’s model, covered by the{' '}
                    <a className="underline" href={BUILTIN_AI_POLICY}>
                        Generative AI Prohibited Uses Policy
                    </a>
                    .
                </p>
            )}
            <DownloadRows ids={[embedder.downloadId, ...(model ? [model.downloadId] : [])]} compact />
        </div>
    );

    if (!file) {
        return (
            <div className="w-full space-y-6">
                <StartSheet
                    dropzone={dropzone}
                    title="Drop a PDF to ask about"
                    hint="One PDF with real text in it. It stays on this device"
                    action="Open a PDF"
                    inputLabel="PDF to ask about"
                    onFiles={openPicked}
                    sample={{ label: 'Try a sample contract', files: ['contract'] }}
                    drive={false}
                    scene={<ChatPdfScene />}
                />
                {status && (
                    <p role="status" className="text-gray-600">
                        {status}
                    </p>
                )}
                {error && <ErrorSlip>{error}</ErrorSlip>}
                {settings}
            </div>
        );
    }

    return (
        <div className="grid items-start gap-8 min-[54rem]:grid-cols-[minmax(0,1fr)_minmax(0,26rem)]">
            <div className="tool-stage min-w-0 space-y-3">
                <p className="break-all text-ink">
                    <span className="text-xl font-semibold">{file.name}</span>{' '}
                    <span className="text-gray-600">
                        {file.pdf.document.numPages} {file.pdf.document.numPages === 1 ? 'page' : 'pages'}
                    </span>
                </p>
                <PageView document={file.pdf.document} page={page ?? 1} />
                <AddFiles dropzone={dropzone} label="Choose another PDF" />
            </div>

            <div className="min-w-0 space-y-5">
                {scanned && (
                    <ErrorSlip>
                        This PDF has no text in it; it looks scanned. Make it searchable with{' '}
                        <Link href="/tools/searchable-pdf" className="underline">
                            Searchable PDF
                        </Link>
                        , then open the result here.
                    </ErrorSlip>
                )}

                <form
                    className="flex flex-wrap gap-3"
                    onSubmit={(e) => {
                        e.preventDefault();
                        if (ready && question.trim()) void ask(question.trim(), embedder, writer);
                    }}
                >
                    <input
                        value={question}
                        onChange={(e) => setQuestion(e.target.value)}
                        aria-label="Question"
                        placeholder="Ask a question about the PDF"
                        className="field min-w-0 flex-1"
                    />
                    <button type="submit" disabled={!ready || !question.trim()} className="btn-primary">
                        Ask
                    </button>
                    {status !== null && (
                        <button type="button" onClick={stop} className="btn-secondary">
                            Stop
                        </button>
                    )}
                </form>
                {status && (
                    <p role="status" className="text-gray-600">
                        {status}
                    </p>
                )}
                {error && <ErrorSlip>{error}</ErrorSlip>}

                <ul className="divide-y divide-dashed divide-gray-300">
                    {turns.map((turn, i) => (
                        <Answer key={turns.length - i} turn={turn} onPage={setPage} />
                    ))}
                </ul>

                <div className="border-t border-dashed border-gray-300 pt-5">{settings}</div>
            </div>
        </div>
    );
}
