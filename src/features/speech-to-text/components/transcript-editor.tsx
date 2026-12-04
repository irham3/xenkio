"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Copy, DownloadSimple, Trash, Check } from '@phosphor-icons/react/dist/ssr';
import { toast } from "sonner";
import { toSrt, toVtt } from "../lib/subtitles";
import type { TranscriptChunk } from "../types";

interface TranscriptEditorProps {
    transcript: string;
    interimTranscript: string;
    onChange: (value: string) => void;
    onClear: () => void;
    isListening: boolean;
    /** Timestamped segments from on-device transcription, enables subtitle export. */
    chunks?: TranscriptChunk[];
}

export function TranscriptEditor({
    transcript,
    interimTranscript,
    onChange,
    onClear,
    isListening,
    chunks = [],
}: TranscriptEditorProps) {
    const [copied, setCopied] = useState(false);

    const handleCopy = async () => {
        try {
            await navigator.clipboard.writeText(transcript);
            setCopied(true);
            toast.success("Transcript copied to clipboard");
            setTimeout(() => setCopied(false), 2000);
        } catch {
            toast.error("Failed to copy transcript");
        }
    };

    const download = (content: string, extension: "txt" | "srt" | "vtt") => {
        const url = URL.createObjectURL(new Blob([content], { type: "text/plain" }));
        const a = document.createElement("a");
        a.href = url;
        a.download = `transcript-${new Date().toISOString().slice(0, 19).replace(/:/g, "-")}.${extension}`;
        a.click();
        URL.revokeObjectURL(url);
        toast.success("Transcript downloaded");
    };

    const handleClear = () => {
        if (confirm("Clear the transcript?")) {
            onClear();
            toast.info("Transcript cleared");
        }
    };

    return (
        <div className="panel flex h-full w-full flex-col gap-4 p-4 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-lg font-semibold text-ink">Transcript</h2>
                <div className="flex flex-wrap gap-2">
                    <Button
                        variant="outline"
                        onClick={handleCopy}
                        disabled={!transcript}
                    >
                        {copied ? <Check className="h-4 w-4 mr-2"  weight="duotone"/> : <Copy className="h-4 w-4 mr-2"  weight="duotone"/>}
                        {copied ? "Copied" : "Copy"}
                    </Button>
                    <Button
                        variant="outline"
                        onClick={() => download(transcript, "txt")}
                        disabled={!transcript}
                    >
                        <DownloadSimple className="h-4 w-4 mr-2"  weight="duotone"/>
                        Export
                    </Button>
                    {chunks.length > 0 && (
                        <Button variant="outline" onClick={() => download(toSrt(chunks), "srt")}>
                            <DownloadSimple className="h-4 w-4 mr-2" weight="duotone" />
                            SRT
                        </Button>
                    )}
                    {chunks.length > 0 && (
                        <Button variant="outline" onClick={() => download(toVtt(chunks), "vtt")}>
                            <DownloadSimple className="h-4 w-4 mr-2" weight="duotone" />
                            VTT
                        </Button>
                    )}
                    <Button
                        variant="ghost"
                        onClick={handleClear}
                        disabled={!transcript}
                        className="text-error-600 hover:bg-error-50 hover:text-error-600"
                    >
                        <Trash className="h-4 w-4 mr-2"  weight="duotone"/>
                        Clear
                    </Button>
                </div>
            </div>

            <div className="relative flex min-h-[20rem] flex-1 flex-col">
                <textarea
                    value={transcript}
                    onChange={(e) => onChange(e.target.value)}
                    placeholder="Your transcript appears here..."
                    aria-label="Transcript"
                    className="field min-h-[20rem] flex-1 resize-none text-base leading-relaxed"
                />
                {isListening && interimTranscript && (
                    <div className="absolute bottom-4 left-4 right-4 pointer-events-none">
                        <span className="rounded bg-washi-deep px-2 py-1 text-gray-600">
                            {interimTranscript}
                        </span>
                    </div>
                )}
            </div>
            <div className="text-right text-xs text-gray-600">
                {transcript.length} characters | {transcript.split(/\s+/).filter(Boolean).length} words
            </div>
        </div>
    );
}
