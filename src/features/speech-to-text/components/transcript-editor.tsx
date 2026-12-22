'use client';

import { useState } from 'react';
import { Leaf } from '@/components/tools/spread';
import { toast } from 'sonner';
import { toSrt, toVtt } from '../lib/subtitles';
import type { TranscriptChunk } from '../types';

interface TranscriptEditorProps {
    transcript: string;
    onChange: (value: string) => void;
    onClear: () => void;
    /** Timestamped segments from on-device transcription, enables subtitle export. */
    chunks?: TranscriptChunk[];
}

export function TranscriptEditor({ transcript, onChange, onClear, chunks = [] }: TranscriptEditorProps) {
    const [copied, setCopied] = useState(false);

    const handleCopy = async () => {
        try {
            await navigator.clipboard.writeText(transcript);
            setCopied(true);
            toast.success('Transcript copied to clipboard');
            setTimeout(() => setCopied(false), 2000);
        } catch {
            toast.error('Failed to copy transcript');
        }
    };

    const download = (content: string, extension: 'txt' | 'srt' | 'vtt') => {
        const url = URL.createObjectURL(new Blob([content], { type: 'text/plain' }));
        const a = document.createElement('a');
        a.href = url;
        a.download = `transcript-${new Date().toISOString().slice(0, 19).replace(/:/g, '-')}.${extension}`;
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
        toast.success('Transcript downloaded');
    };

    const handleClear = () => {
        if (confirm('Clear the transcript?')) {
            onClear();
            toast.info('Transcript cleared');
        }
    };

    const words = transcript.split(/\s+/).filter(Boolean).length;

    return (
        <Leaf
            title="Transcript"
            htmlFor="transcript-text"
            actions={
                <>
                    <button type="button" onClick={handleCopy} disabled={!transcript} className="link-action">
                        {copied ? 'Copied' : 'Copy'}
                    </button>
                    <button
                        type="button"
                        onClick={() => download(transcript, 'txt')}
                        disabled={!transcript}
                        className="link-action"
                    >
                        Export
                    </button>
                    {chunks.length > 0 && (
                        <>
                            <button
                                type="button"
                                onClick={() => download(toSrt(chunks), 'srt')}
                                className="link-action"
                            >
                                SRT
                            </button>
                            <button
                                type="button"
                                onClick={() => download(toVtt(chunks), 'vtt')}
                                className="link-action"
                            >
                                VTT
                            </button>
                        </>
                    )}
                    <button type="button" onClick={handleClear} disabled={!transcript} className="link-action">
                        Clear
                    </button>
                </>
            }
            foot={`${transcript.length} characters, ${words} words`}
        >
            <textarea
                id="transcript-text"
                value={transcript}
                onChange={(e) => onChange(e.target.value)}
                placeholder="Your transcript appears here…"
                className="ruled w-full flex-1"
            />
        </Leaf>
    );
}
