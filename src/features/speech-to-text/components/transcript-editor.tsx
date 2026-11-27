"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Copy, DownloadSimple, Trash, Check } from '@phosphor-icons/react/dist/ssr';
import { toast } from "sonner";
import { toSrt } from "../lib/srt";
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

    const download = (content: string, extension: "txt" | "srt") => {
        const url = URL.createObjectURL(new Blob([content], { type: "text/plain" }));
        const a = document.createElement("a");
        a.href = url;
        a.download = `transcript-${new Date().toISOString().slice(0, 19).replace(/:/g, "-")}.${extension}`;
        a.click();
        URL.revokeObjectURL(url);
        toast.success("Transcript downloaded");
    };

    const handleClear = () => {
        if (confirm("Are you sure you want to clear the transcript?")) {
            onClear();
            toast.info("Transcript cleared");
        }
    };

    return (
        <div className="space-y-4 w-full bg-card p-4 rounded-xl shadow-sm border">
            <div className="flex items-center justify-between">
                <h3 className="text-lg font-semibold">Transcript</h3>
                <div className="flex gap-2">
                    <Button
                        variant="outline"
                        size="sm"
                        onClick={handleCopy}
                        disabled={!transcript}
                    >
                        {copied ? <Check className="h-4 w-4 mr-2"  weight="duotone"/> : <Copy className="h-4 w-4 mr-2"  weight="duotone"/>}
                        {copied ? "Copied" : "Copy"}
                    </Button>
                    <Button
                        variant="outline"
                        size="sm"
                        onClick={() => download(transcript, "txt")}
                        disabled={!transcript}
                    >
                        <DownloadSimple className="h-4 w-4 mr-2"  weight="duotone"/>
                        Export
                    </Button>
                    {chunks.length > 0 && (
                        <Button variant="outline" size="sm" onClick={() => download(toSrt(chunks), "srt")}>
                            <DownloadSimple className="h-4 w-4 mr-2" weight="duotone" />
                            SRT
                        </Button>
                    )}
                    <Button
                        variant="ghost"
                        size="sm"
                        onClick={handleClear}
                        disabled={!transcript}
                        className="text-destructive hover:text-destructive hover:bg-destructive/10"
                    >
                        <Trash className="h-4 w-4 mr-2"  weight="duotone"/>
                        Clear
                    </Button>
                </div>
            </div>

            <div className="relative min-h-[300px]">
                <Textarea
                    value={transcript}
                    onChange={(e) => onChange(e.target.value)}
                    placeholder="Your speech will appear here..."
                    aria-label="Transcript"
                    className="min-h-[300px] text-lg leading-relaxed resize-none p-4 font-normal"
                />
                {isListening && interimTranscript && (
                    <div className="absolute bottom-4 left-4 right-4 pointer-events-none">
                        <span className="text-muted-foreground italic bg-background/80 px-2 py-1 rounded">
                            {interimTranscript}
                        </span>
                    </div>
                )}
            </div>
            <div className="text-xs text-muted-foreground text-right">
                {transcript.length} characters | {transcript.split(/\s+/).filter(Boolean).length} words
            </div>
        </div>
    );
}
