'use client';

import { useState } from 'react';
import { Check, Copy, DownloadSimple } from '@phosphor-icons/react/dist/ssr';
import { ErrorSlip } from '@/components/tools/spread';
import { useClipboard } from '@/hooks/use-clipboard';
import { save } from '@/lib/batch-download';
import { redactText, type Span } from '../lib/detect';
import { findInTexts, type Look } from '../lib/find';
import { useJob } from './use-job';
import { FindingList } from './finding-list';

export function TextScrubber({ look }: { look: Look }) {
    const [text, setText] = useState('');
    const [spans, setSpans] = useState<(Span & { id: string; on: boolean })[] | null>(null);
    const { busy, error, run, cancel, currentResults } = useJob(look);
    const { isCopied, copy } = useClipboard();

    const find = () =>
        run(async (signal) => {
            const [found] = await findInTexts([text], look, signal);
            signal.throwIfAborted();
            setSpans(found.map((span) => ({ ...span, id: String(span.start), on: true })));
        });
    const result =
        spans &&
        redactText(
            text,
            spans.filter((span) => span.on),
        );

    return (
        <div className="space-y-4">
            <textarea
                value={text}
                onChange={(event) => {
                    cancel();
                    setText(event.target.value);
                    setSpans(null);
                }}
                aria-label="Text to scrub"
                placeholder="Paste the text here"
                rows={8}
                className="field w-full"
            />
            <button type="button" onClick={find} disabled={busy || text.trim() === ''} className="btn-primary">
                {busy ? 'Looking…' : 'Find personal data'}
            </button>
            {error && <ErrorSlip>{error}</ErrorSlip>}
            {currentResults && spans && (
                <FindingList
                    items={spans}
                    onChange={(ids, on) =>
                        setSpans(spans.map((span) => (ids.includes(span.id) ? { ...span, on } : span)))
                    }
                />
            )}
            {currentResults && result !== null && (
                <>
                    <pre className="panel max-h-72 overflow-auto p-4 font-sans whitespace-pre-wrap text-ink">
                        {result}
                    </pre>
                    <div className="flex flex-wrap gap-3">
                        <button type="button" onClick={() => void copy(result)} className="btn-primary">
                            {isCopied ? (
                                <Check className="size-4" weight="bold" />
                            ) : (
                                <Copy className="size-4" weight="bold" />
                            )}
                            {isCopied ? 'Copied' : 'Copy'}
                        </button>
                        <button
                            type="button"
                            onClick={() => save(new Blob([result], { type: 'text/plain' }), 'scrubbed.txt')}
                            className="btn-secondary"
                        >
                            <DownloadSimple className="size-4" weight="bold" /> Download
                        </button>
                    </div>
                </>
            )}
        </div>
    );
}
