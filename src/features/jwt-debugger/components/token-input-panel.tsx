'use client';

import { useRef } from 'react';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { ClearButton } from '@/components/shared/clear-button';
import { CopyButton } from '@/components/shared/copy-button';
import { JwtOptions } from '../types';
import { decodeToken, JWT_ALGORITHMS, normalizeToken, usesSharedSecret } from '../lib/jwt';
import { CaretDown, Lock, ArrowsCounterClockwise } from '@phosphor-icons/react/dist/ssr';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';

import {
    TooltipProvider,
} from '@/components/ui/tooltip';

import { JsonHighlighter } from '@/components/shared/json-highlighter';
import { STANDARD_CLAIMS } from '../types';

interface TokenInputPanelProps {
    options: JwtOptions;
    updateOption: <K extends keyof JwtOptions>(key: K, value: JwtOptions[K]) => void;
}

/** The key field follows the token's own algorithm when decoding. */
function activeAlgorithm({ mode, token, algorithm }: JwtOptions): string {
    if (mode === 'encode') return algorithm;
    try {
        return decodeToken(normalizeToken(token)).header.alg ?? algorithm;
    } catch {
        return algorithm;
    }
}

export function TokenInputPanel({ options, updateOption }: TokenInputPanelProps) {
    const isDecode = options.mode === 'decode';
    const isSharedSecret = usesSharedSecret(activeAlgorithm(options));
    const textareaRef = useRef<HTMLTextAreaElement>(null);
    const highlightRef = useRef<HTMLDivElement>(null);

    const handleClear = () => {
        if (isDecode) {
            updateOption('token', '');
        } else {
            updateOption('payload', '{\n  \n}');
        }
    };

    const handleScroll = () => {
        if (textareaRef.current && highlightRef.current) {
            highlightRef.current.scrollTop = textareaRef.current.scrollTop;
            highlightRef.current.scrollLeft = textareaRef.current.scrollLeft;
        }
    };

    // Signing is live, so re-signing only has to move the timestamps, keeping the lifetime.
    const handleReSign = () => {
        try {
            const current = JSON.parse(options.payload);
            const iat = Math.floor(Date.now() / 1000);
            const lifetime = typeof current.exp === 'number' && typeof current.iat === 'number'
                ? current.exp - current.iat
                : null;
            const next = { ...current, iat, ...(lifetime === null ? {} : { exp: iat + lifetime }) };
            updateOption('payload', JSON.stringify(next, null, 2));
        } catch {
            toast.error('Fix the payload JSON first.');
        }
    };

    const sharedClass = "w-full h-full p-4 font-mono text-[13px] leading-relaxed break-all whitespace-pre-wrap border-0 outline-none resize-none bg-transparent";

    return (
        <div className="p-5 lg:p-6 border-b lg:border-b-0 lg:border-r border-gray-100 bg-white space-y-6">
            <div className="space-y-3">
                <div className="flex items-center justify-between">
                    <Label className="text-sm font-semibold text-gray-900 uppercase tracking-tight">
                        {isDecode ? 'Encoded Token' : 'Payload (JSON)'}
                    </Label>
                    <div className="flex gap-2">
                        {((isDecode && options.token) || (!isDecode && options.payload)) && (
                            <CopyButton
                                value={isDecode ? options.token : options.payload}
                                size="sm"
                                variant="ghost"
                                className="h-6 px-2 text-xs"
                            />
                        )}
                        <ClearButton onClick={handleClear} size="sm" variant="ghost" className="h-6 px-2 text-xs" />
                    </div>
                </div>

                <TooltipProvider delayDuration={0}>
                    <div className="relative w-full h-[300px] bg-white border border-gray-200 rounded-xl overflow-hidden focus-within:ring-4 focus-within:ring-primary-500/10 focus-within:border-primary-500 transition-all group">
                        {/* Highlight Layer (Visual) */}
                        <div
                            ref={highlightRef}
                            className={cn(sharedClass, "absolute inset-0 z-20 text-transparent overflow-hidden pointer-events-none select-none")}
                            aria-hidden="true"
                        >
                            {isDecode && options.token ? (
                                options.token.split('.').map((part, index, array) => (
                                    <span key={index}>
                                        <span className={cn(
                                            "font-medium",
                                            index === 0 && "text-red-500",
                                            index === 1 && "text-purple-500",
                                            index === 2 && "text-blue-500",
                                            index > 2 && "text-gray-500"
                                        )}>{part}</span>
                                        {index < array.length - 1 && <span className="text-gray-400 font-bold">.</span>}
                                    </span>
                                ))
                            ) : !isDecode && options.payload ? (
                                <JsonHighlighter json={options.payload} keyTooltips={STANDARD_CLAIMS} />
                            ) : null}
                        </div>

                        {/* Editor Layer (Input) */}
                        <textarea
                            ref={textareaRef}
                            onScroll={handleScroll}
                            value={isDecode ? options.token : options.payload}
                            onChange={(e) => updateOption(isDecode ? 'token' : 'payload', e.target.value)}
                            placeholder={isDecode ? 'Paste your JWT token here...' : 'Enter your payload JSON...'}
                            className={cn(
                                sharedClass,
                                "absolute inset-0 z-10 caret-gray-900 focus:ring-0",
                                // Hide text if content exists to show highlight layer
                                ((isDecode && options.token) || (!isDecode && options.payload))
                                    ? "text-transparent placeholder:text-gray-400"
                                    : "text-gray-900 placeholder:text-gray-400"
                            )}
                            spellCheck={false}
                        />

                        {/* Copy Button */}
                        {((isDecode && options.token) || (!isDecode && options.payload)) && (
                            <div className="absolute top-3 right-3 z-20 opacity-0 group-hover:opacity-100 transition-opacity duration-200 pointer-events-none group-hover:pointer-events-auto">
                                {/* Add pointer-events handling to ensure button is clickable */}
                                <CopyButton
                                    value={isDecode ? options.token : options.payload}
                                    size="sm"
                                    variant="outline"
                                    className="h-7 px-2 text-xs bg-white/80 backdrop-blur-sm border-gray-200 hover:bg-white shadow-sm"
                                />
                            </div>
                        )}
                    </div>
                </TooltipProvider>
            </div>

            {!isDecode && (
                <div className="space-y-4">
                    <div className="grid grid-cols-1 gap-4">
                        <div className="space-y-2">
                            <Label className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Algorithm</Label>
                            <div className="relative">
                                <select
                                    value={options.algorithm}
                                    onChange={(e) => updateOption('algorithm', e.target.value)}
                                    className="w-full appearance-none bg-white border border-gray-200 text-gray-900 text-sm font-medium rounded-xl focus:ring-4 focus:ring-primary-500/10 focus:border-primary-500 block p-3 pr-10 outline-none transition-all cursor-pointer hover:bg-gray-50"
                                >
                                    {JWT_ALGORITHMS.map((alg) => (
                                        <option key={alg.id} value={alg.id}>{alg.label}</option>
                                    ))}
                                </select>
                                <CaretDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none"  weight="duotone"/>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            <div className="space-y-3">
                <Label htmlFor="jwt-key" className="text-sm font-semibold text-gray-900 uppercase tracking-tight">
                    {isSharedSecret ? 'Shared Secret' : isDecode ? 'Public Key' : 'Private Key'}
                </Label>
                {isSharedSecret ? (
                    <>
                        <div className="relative group">
                            <div className="absolute left-3 top-0 bottom-0 flex items-center justify-center text-gray-400 pointer-events-none">
                                <Lock className="w-4 h-4"  weight="duotone"/>
                            </div>
                            <input
                                id="jwt-key"
                                type="text"
                                value={options.secret}
                                onChange={(e) => updateOption('secret', e.target.value)}
                                placeholder="your-256-bit-secret"
                                autoComplete="off"
                                spellCheck={false}
                                className="w-full h-11 p-3 pl-10 pr-12 text-sm font-mono bg-white border border-gray-200 rounded-xl focus:ring-4 focus:ring-primary-500/10 focus:border-primary-500 outline-none transition-all"
                            />
                            {options.secret && (
                                <div className="absolute right-2 top-0 bottom-0 flex items-center justify-center opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity duration-200">
                                    <CopyButton
                                        value={options.secret}
                                        size="icon"
                                        variant="ghost"
                                        className="h-8 w-8 text-gray-500 hover:text-gray-900 hover:bg-gray-100 rounded-lg bg-transparent"
                                    />
                                </div>
                            )}
                        </div>
                        <label className="flex items-center gap-2 text-xs text-gray-600 cursor-pointer">
                            <input
                                type="checkbox"
                                checked={options.isBase64Secret}
                                onChange={(e) => updateOption('isBase64Secret', e.target.checked)}
                                className="w-4 h-4 rounded border-gray-300"
                            />
                            Secret is Base64 encoded
                        </label>
                    </>
                ) : (
                    <textarea
                        id="jwt-key"
                        value={options.secret}
                        onChange={(e) => updateOption('secret', e.target.value)}
                        placeholder={isDecode
                            ? '-----BEGIN PUBLIC KEY----- or a public JWK'
                            : '-----BEGIN PRIVATE KEY----- or a private JWK'}
                        spellCheck={false}
                        className="w-full h-32 p-3 text-xs font-mono bg-white border border-gray-200 rounded-xl focus:ring-4 focus:ring-primary-500/10 focus:border-primary-500 outline-none transition-all resize-y"
                    />
                )}
                <p className="text-[11px] text-gray-400 italic font-medium">
                    {isDecode ? 'Used to verify the token signature' : 'Used to sign the generated token'}
                </p>
            </div>

            {!isDecode && (
                <div className="pt-2">
                    <Button
                        onClick={handleReSign}
                        className="w-full h-11 bg-primary-600 hover:bg-primary-700 text-white font-semibold shadow-sm transition-all"
                    >
                        <ArrowsCounterClockwise className="w-4 h-4 mr-2" />
                        Re-Sign Token
                    </Button>
                </div>
            )}
        </div>
    );
}

