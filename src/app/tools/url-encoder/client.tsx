"use client";

import { useState } from "react";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { WarningCircle, FileCode, FileText } from '@phosphor-icons/react/dist/ssr';
import { cn } from "@/lib/utils";
import { motion, AnimatePresence } from 'framer-motion';
import { CopyButton, ClearButton } from '@/components/shared';

const URL_MODES = [
    { id: 'encode', name: 'Encoder', description: 'Convert text to URL-encoded format' },
    { id: 'decode', name: 'Decoder', description: 'Convert URL-encoded text back to standard text' }
] as const;

export default function UrlEncoderClient() {
    const [input, setInput] = useState("");
    const [output, setOutput] = useState("");
    const [mode, setMode] = useState<"encode" | "decode">("encode");
    const [error, setError] = useState<string | null>(null);
    const [isFullUrl, setIsFullUrl] = useState(false);
    const [plusAsSpace, setPlusAsSpace] = useState(false);

    const processConversion = () => {
        if (!input) {
            setOutput("");
            setError(null);
            return;
        }

        try {
            setError(null);
            if (mode === "encode") {
                setOutput(isFullUrl ? encodeURI(input) : encodeURIComponent(input));
            } else {
                const source = plusAsSpace ? input.replace(/\+/g, " ") : input;
                setOutput(isFullUrl ? decodeURI(source) : decodeURIComponent(source));
            }
        } catch {
            setError(mode === "encode"
                ? "The text contains a broken character (an unpaired surrogate)."
                : "Invalid escape sequence: every % must be followed by two hex digits forming valid UTF-8.");
            setOutput("");
        }
    };

    const handleInputChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
        const value = e.target.value;
        setInput(value);
        setOutput("");
        setError(null);
    };

    const handleClear = () => {
        setInput("");
        setOutput("");
        setError(null);
    };

    const setModeAndProcess = (newMode: "encode" | "decode") => {
        setMode(newMode);
        setOutput("");
        setError(null);
    };

    const toggleOption = (update: (checked: boolean) => void) => (e: React.ChangeEvent<HTMLInputElement>) => {
        update(e.target.checked);
        setOutput("");
        setError(null);
    };

    const currentModeInfo = URL_MODES.find(m => m.id === mode);

    return (
        <div className="w-full">
            <div
                className="flex items-center gap-1 p-1 bg-gray-100/80 rounded-xl mb-6 w-full border border-gray-200"
                role="tablist"
            >
                {URL_MODES.map((m) => (
                    <button
                        key={m.id}
                        role="tab"
                        aria-selected={mode === m.id}
                        onClick={() => setModeAndProcess(m.id)}
                        className={cn(
                            "flex-1 flex items-center justify-center gap-2 px-4 py-2 text-sm font-medium rounded-lg transition-all duration-200 cursor-pointer",
                            mode === m.id
                                ? "bg-white text-primary-600 shadow-sm border border-gray-100"
                                : "text-gray-500 hover:text-gray-700 hover:bg-gray-200/50"
                        )}
                    >
                        {m.id === 'encode' ? <FileCode className="w-4 h-4"  weight="duotone"/> : <FileText className="w-4 h-4"  weight="duotone"/>}
                        {m.name}
                    </button>
                ))}
            </div>

            <div className="bg-white rounded-2xl border border-gray-200 overflow-hidden shadow-soft">
                <div className="grid lg:grid-cols-2 gap-0">
                    <div className="p-5 lg:p-6 border-b lg:border-b-0 lg:border-r border-gray-100 bg-white">
                        <div className="space-y-4">
                            <div className="flex items-baseline justify-between">
                                <Label htmlFor="input-text" className="text-sm font-semibold text-gray-800">
                                    {mode === 'encode' ? 'Text to Encode' : 'URL to Decode'}
                                </Label>
                                <span className="text-xs text-gray-400 font-medium tabular-nums">
                                    {input.length} chars
                                </span>
                            </div>

                            <textarea
                                id="input-text"
                                value={input}
                                onChange={handleInputChange}
                                placeholder={mode === 'encode'
                                    ? "Type or paste text to encode..."
                                    : "Paste URL encoded text to decode..."
                                }
                                className="w-full min-h-75 p-4 text-[14px] leading-relaxed bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-primary-500/20 focus:border-primary-400 focus:bg-white outline-none transition-all resize-none placeholder:text-gray-400 font-mono"
                            />

                            <div className="flex flex-col gap-2 text-sm text-gray-600">
                                <label className="flex items-center gap-2 cursor-pointer">
                                    <input type="checkbox" checked={isFullUrl} onChange={toggleOption(setIsFullUrl)} className="w-4 h-4 rounded border-gray-300" />
                                    Treat as a full URL (keep : / ? &amp; = #)
                                </label>
                                {mode === 'decode' && (
                                    <label className="flex items-center gap-2 cursor-pointer">
                                        <input type="checkbox" checked={plusAsSpace} onChange={toggleOption(setPlusAsSpace)} className="w-4 h-4 rounded border-gray-300" />
                                        Read + as a space (form and query strings)
                                    </label>
                                )}
                            </div>

                            <div className="flex items-center gap-2">
                                <Button
                                    onClick={processConversion}
                                    disabled={!input}
                                    className="flex-1"
                                >
                                    {mode === 'encode' ? 'Encode' : 'Decode'}
                                </Button>
                                <ClearButton onClick={handleClear} disabled={!input} className="flex-1" />
                            </div>

                            <p className="text-xs text-gray-500 leading-relaxed pt-2">
                                {currentModeInfo?.description}
                            </p>
                        </div>
                    </div>

                    <div className="p-5 lg:p-6 bg-gray-50/50 flex flex-col min-h-75">
                        <div className="flex flex-col h-full">
                            <div className="flex items-center justify-between mb-4">
                                <h3 className="text-sm font-semibold text-gray-800">
                                    {mode === 'encode' ? 'Encoded Output' : 'Decoded Text'}
                                </h3>
                                {output && !error && (
                                    <span className="text-xs text-gray-400 font-medium tabular-nums">
                                        {output.length} chars
                                    </span>
                                )}
                            </div>

                            <div className="flex-1 relative group h-full">
                                <AnimatePresence mode="wait">
                                    <motion.div
                                        key={error ? 'error' : output ? 'output' : 'empty'}
                                        initial={{ opacity: 0, y: 5 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        exit={{ opacity: 0, y: -5 }}
                                        transition={{ duration: 0.2 }}
                                        className={cn(
                                            "w-full h-full min-h-75 max-h-150 overflow-auto whitespace-pre-wrap p-4 rounded-xl border font-mono text-[13px] leading-relaxed break-all transition-all duration-300",
                                            error
                                                ? "bg-red-50 border-red-200 text-red-600"
                                                : output
                                                    ? "bg-white border-gray-200 text-gray-700 shadow-sm font-mono"
                                                    : "bg-white/50 border-dashed border-gray-200 text-gray-400 is-empty"
                                        )}
                                    >
                                        {error ? (
                                            <div className="flex flex-col items-center justify-center h-full gap-3 py-8">
                                                <WarningCircle className="w-10 h-10 text-red-400"  weight="duotone"/>
                                                <p className="font-semibold text-sm">Decoding Error</p>
                                                <p className="text-xs opacity-80 text-center max-w-62.5">{error}</p>
                                            </div>
                                        ) : output ? (
                                            output
                                        ) : (
                                            <div className="flex flex-col items-center justify-center h-full gap-3 py-8 opacity-50">
                                                {mode === 'encode' ? (
                                                    <FileCode className="w-10 h-10 text-gray-300"  weight="duotone"/>
                                                ) : (
                                                    <FileText className="w-10 h-10 text-gray-300"  weight="duotone"/>
                                                )}
                                                <p className="text-sm text-center">
                                                    {mode === 'encode'
                                                        ? 'Enter text and click Encode to see URL encoded output...'
                                                        : 'Enter URL encoded text and click Decode...'
                                                    }
                                                </p>
                                            </div>
                                        )}
                                    </motion.div>
                                </AnimatePresence>

                                {output && !error && (
                                    <div className="absolute top-3 right-3">
                                        <CopyButton value={output} size="sm" />
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
