'use client';

import { useBase64 } from '@/features/base64-encoder/hooks/use-base64';
import { BASE64_MODES } from '@/features/base64-encoder/constants';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import {
    ArrowsLeftRight,
    DownloadSimple,
    FileCode,
    FileText,
    UploadSimple,
    WarningCircle,
} from '@phosphor-icons/react/dist/ssr';
import { cn } from '@/lib/utils';
import { motion, AnimatePresence } from 'motion/react';
import { toast } from 'sonner';
import { DriveLinkImport, CopyButton, ClearButton, EmptyState } from '@/components/shared';

export default function Base64EncoderClient() {
    const { options, result, isEncoding, updateOption, process, encodeFile, swapInputOutput, clear } = useBase64();

    const downloadEncoded = () => {
        if (!result?.fullOutput) return;
        const url = URL.createObjectURL(result.fullOutput);
        const link = document.createElement('a');
        link.href = url;
        link.download = 'encoded.txt';
        link.click();
        URL.revokeObjectURL(url);
    };

    const copyEncoded = async () => {
        if (!result?.fullOutput) return;
        try {
            await navigator.clipboard.writeText(await result.fullOutput.text());
            toast.success('Copied the full result');
        } catch {
            toast.error('Could not copy this much text. Download it instead.');
        }
    };

    const downloadDecoded = () => {
        if (!result?.file) return;
        const url = URL.createObjectURL(new Blob([result.file.bytes], { type: result.file.mimeType }));
        const link = document.createElement('a');
        const subtype = result.file.mimeType.split('/')[1]?.split('+')[0];
        link.href = url;
        link.download = `decoded.${subtype && subtype !== 'octet-stream' ? subtype : 'bin'}`;
        link.click();
        URL.revokeObjectURL(url);
    };

    return (
        <div className="w-full">
            {/* Mode Switcher */}
            <div
                className="flex items-center gap-1 p-1 bg-washi-deep rounded-full mb-6 w-full [&_button]:min-h-11 [&_button]:rounded-full"
                role="tablist"
                aria-label="Base64 mode selection"
            >
                {BASE64_MODES.map((mode) => (
                    <button
                        key={mode.id}
                        role="tab"
                        aria-selected={options.mode === mode.id}
                        onClick={() => updateOption('mode', mode.id)}
                        className={cn(
                            'flex-1 flex items-center justify-center gap-2 px-4 py-2 text-sm font-medium rounded-lg transition-colors duration-200',
                            options.mode === mode.id
                                ? 'bg-solid text-white'
                                : 'text-gray-600 hover:text-gray-700 hover:bg-surface',
                        )}
                    >
                        {mode.id === 'encode' ? (
                            <FileCode className="w-4 h-4" weight="duotone" />
                        ) : (
                            <FileText className="w-4 h-4" weight="duotone" />
                        )}
                        {mode.name}
                    </button>
                ))}
            </div>

            {/* Main Tool Area */}
            <div className="panel overflow-hidden">
                <div className="grid lg:grid-cols-2 gap-0">
                    {/* LEFT PANEL: Input */}
                    <div className="p-5 lg:p-6 border-b lg:border-b-0 lg:border-r border-gray-100 bg-surface">
                        <div className="space-y-4">
                            {/* Input Header */}
                            <div className="flex items-baseline justify-between">
                                <Label htmlFor="input-text" className="text-sm font-semibold text-ink">
                                    {options.mode === 'encode' ? 'Text to encode' : 'Base64 to decode'}
                                </Label>
                                <span className="text-xs text-gray-400 font-medium tabular-nums">
                                    {options.input.length} chars
                                </span>
                            </div>

                            {/* Input Textarea */}
                            <textarea
                                id="input-text"
                                value={options.input}
                                onChange={(e) => updateOption('input', e.target.value)}
                                placeholder={
                                    options.mode === 'encode'
                                        ? 'Type or paste text to encode...'
                                        : 'Paste Base64 string to decode...'
                                }
                                className="field w-full min-h-50 text-[14px] leading-relaxed resize-none font-mono"
                            />

                            <div className="flex items-center gap-2">
                                <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={swapInputOutput}
                                    disabled={!result?.output || !!result.error || !!result.fullOutput}
                                    className="flex-1 gap-2 cursor-pointer"
                                >
                                    <ArrowsLeftRight className="w-4 h-4" weight="duotone" />
                                    Swap
                                </Button>
                                <ClearButton onClick={clear} disabled={!options.input} className="flex-1" />
                            </div>

                            {options.mode === 'encode' && (
                                <>
                                    <label className="flex items-center gap-2 text-sm text-gray-600 cursor-pointer">
                                        <input
                                            type="checkbox"
                                            checked={options.urlSafe}
                                            onChange={(e) => updateOption('urlSafe', e.target.checked)}
                                            className="w-4 h-4 rounded border-gray-300"
                                        />
                                        URL-safe alphabet, no padding
                                    </label>
                                    <label className="field flex items-center justify-center gap-2 h-10 text-sm font-medium focus-within:ring-2 focus-within:ring-primary-500 cursor-pointer">
                                        <UploadSimple className="w-4 h-4" weight="duotone" />
                                        {isEncoding ? 'Encoding file...' : 'Encode a file'}
                                        <input
                                            type="file"
                                            disabled={isEncoding}
                                            className="sr-only"
                                            onChange={(e) => {
                                                const file = e.target.files?.[0];
                                                e.target.value = '';
                                                if (file) void encodeFile(file);
                                            }}
                                        />
                                    </label>
                                    <DriveLinkImport onFile={(file) => void encodeFile(file)} disabled={isEncoding} />
                                </>
                            )}

                            {/* Process Button */}
                            <div className="pt-2">
                                <Button
                                    onClick={process}
                                    disabled={!options.input}
                                    className="w-full bg-solid hover:bg-solid-hover text-white shadow-sm transition-colors"
                                >
                                    {options.mode === 'encode' ? 'Encode to Base64' : 'Decode from Base64'}
                                </Button>
                            </div>
                        </div>
                    </div>

                    {/* RIGHT PANEL: Output */}
                    <div className="p-5 lg:p-6 bg-gray-50/50 flex flex-col min-h-75">
                        <div className="flex flex-col h-auto">
                            {/* Output Header */}
                            <div className="flex items-center justify-between mb-4">
                                <h3 className="text-sm font-semibold text-ink">
                                    {options.mode === 'encode' ? 'Base64 output' : 'Decoded text'}
                                </h3>
                                {result?.fullOutput && (
                                    <div className="flex items-center gap-2">
                                        <Button
                                            variant="outline"
                                            size="sm"
                                            onClick={() => void copyEncoded()}
                                            className="gap-2 cursor-pointer"
                                        >
                                            Copy all
                                        </Button>
                                        <Button
                                            variant="outline"
                                            size="sm"
                                            onClick={downloadEncoded}
                                            className="gap-2 cursor-pointer"
                                        >
                                            <DownloadSimple className="w-4 h-4" weight="duotone" />
                                            Download .txt
                                        </Button>
                                    </div>
                                )}
                                {result?.file && (
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        onClick={downloadDecoded}
                                        className="gap-2 cursor-pointer"
                                    >
                                        <DownloadSimple className="w-4 h-4" weight="duotone" />
                                        Download file
                                    </Button>
                                )}
                            </div>

                            {/* Output Area */}
                            <div className="flex-1 relative group" aria-live="polite" aria-label="Conversion result">
                                <AnimatePresence mode="wait">
                                    <motion.div
                                        key={result?.error ? 'error' : result?.output ? 'output' : 'empty'}
                                        initial={{ opacity: 0, y: 5 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        exit={{ opacity: 0, y: -5 }}
                                        transition={{ duration: 0.2 }}
                                        className={cn(
                                            'w-full min-h-50 max-h-120 overflow-auto whitespace-pre-wrap p-4 rounded-xl border font-mono text-[13px] leading-relaxed break-all transition-colors duration-300',
                                            result?.error
                                                ? 'bg-error-50 border-error-500/30 text-error-600'
                                                : result?.output
                                                  ? 'bg-surface border-gray-200 text-gray-700 shadow-sm'
                                                  : 'bg-surface/50 border-dashed border-gray-200 text-gray-400',
                                        )}
                                    >
                                        {result?.error ? (
                                            <div className="flex flex-col items-center justify-center h-full gap-3 py-8">
                                                <WarningCircle className="w-10 h-10 text-error-600" weight="duotone" />
                                                <p className="font-semibold text-sm">
                                                    {result.mode === 'encode' ? 'Encoding error' : 'Decoding error'}
                                                </p>
                                                <p className="text-xs opacity-80 text-center max-w-62.5">
                                                    {result.error}
                                                </p>
                                            </div>
                                        ) : result?.output ? (
                                            result.output
                                        ) : (
                                            <EmptyState>
                                                {options.mode === 'encode'
                                                    ? 'Base64 output appears here'
                                                    : 'Decoded text appears here'}
                                            </EmptyState>
                                        )}
                                    </motion.div>
                                </AnimatePresence>

                                {result?.output && !result.error && !result.fullOutput && (
                                    <div className="absolute top-3 right-3">
                                        <CopyButton value={result.output} size="sm" />
                                    </div>
                                )}
                            </div>

                            {result?.fullOutput && (
                                <p className="mt-3 text-xs text-gray-600">
                                    Showing the first {result.output.length.toLocaleString()} characters. Copy all or
                                    download the file for the full result.
                                </p>
                            )}

                            {/* Stats */}
                            {result?.output && !result.error && (
                                <div className="mt-4 flex items-center justify-center gap-4 text-xs text-gray-600">
                                    <span>
                                        Input: <strong className="text-gray-700">{result.inputLength}</strong> chars
                                    </span>
                                    <span className="text-gray-300">→</span>
                                    <span>
                                        Output: <strong className="text-gray-700">{result.outputLength}</strong> chars
                                    </span>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
