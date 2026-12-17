'use client';

import { Switch } from '@/components/ui/switch';
import { useMemo, useState, useRef } from 'react';
import Image from 'next/image';
import { useSvgOptimizer } from '../hooks/use-svg-optimizer';
import { SAMPLE_SVG } from '../constants';
import { formatBytes, formatSizeChange, toPreviewUrl } from '../lib/svg-optimizer-utils';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import {
    Copy,
    Check,
    DownloadSimple,
    UploadSimple,
    ArrowCounterClockwise,
    WarningCircle,
    CaretDown,
    Eye,
    Code,
} from '@phosphor-icons/react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { EmptyState } from '@/components/shared';
import { CompareView } from '@/components/tools/compare-view';
import { useImageSize } from '@/hooks';
import { motion, AnimatePresence } from 'motion/react';

type PreviewTab = 'code' | 'preview';

function SvgImage({ src, label }: { src: string | null; label: string }) {
    const [failed, setFailed] = useState(false);
    return !src || failed ? (
        <p className="text-xs text-gray-500 text-center">This SVG cannot be previewed</p>
    ) : (
        <Image
            src={src}
            alt={label}
            width={192}
            height={192}
            unoptimized
            className="w-full h-48 object-contain"
            onError={() => setFailed(true)}
        />
    );
}

export function SvgOptimizer() {
    const {
        svg,
        multipass,
        plugins,
        result,
        isProcessing,
        optimize,
        updateSvg,
        togglePlugin,
        setAllPlugins,
        toggleMultipass,
        reset,
    } = useSvgOptimizer();

    const [copied, setCopied] = useState(false);
    const [showPlugins, setShowPlugins] = useState(false);
    const [previewTab, setPreviewTab] = useState<PreviewTab>('code');
    const [fileName, setFileName] = useState('optimized');
    const fileInputRef = useRef<HTMLInputElement>(null);

    const success = result && 'output' in result ? result : null;
    const failure = result && 'error' in result ? result.error : null;

    const handleCopy = async () => {
        if (!success) return;
        try {
            await navigator.clipboard.writeText(success.output);
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
        } catch {
            toast.error('Failed to copy');
        }
    };

    const handleDownload = () => {
        if (!success) return;
        const url = URL.createObjectURL(new Blob([success.output], { type: 'image/svg+xml' }));
        const a = document.createElement('a');
        a.href = url;
        a.download = `${fileName}.min.svg`;
        a.click();
        // Revoking in the same tick cancels the download in some browsers.
        setTimeout(() => URL.revokeObjectURL(url), 1000);
    };

    const loadFile = async (file: File) => {
        try {
            updateSvg(await file.text());
            setFileName(file.name.replace(/\.svg$/i, '') || 'optimized');
        } catch {
            toast.error('Could not read the file');
        }
    };

    const enabledCount = plugins.filter((p) => p.enabled).length;
    const originalPreviewUrl = useMemo(() => (svg ? toPreviewUrl(svg) : null), [svg]);
    const output = success?.output;
    const outputPreviewUrl = useMemo(() => (output ? toPreviewUrl(output) : null), [output]);
    const originalSize = useImageSize(originalPreviewUrl);
    const outputSize = useImageSize(outputPreviewUrl);

    return (
        <div className="w-full">
            {/* Main Tool Area */}
            <div className="panel overflow-hidden">
                <div className="grid lg:grid-cols-2 gap-0">
                    {/* LEFT PANEL: Input & Options */}
                    <div className="p-5 lg:p-6 border-b lg:border-b-0 lg:border-r border-gray-100 bg-surface flex flex-col gap-5">
                        {/* SVG Input */}
                        <div className="space-y-2">
                            <div className="flex items-baseline justify-between">
                                <Label htmlFor="svg-input" className="text-sm font-semibold text-ink">
                                    SVG input
                                </Label>
                                <div className="flex items-center gap-2">
                                    <span className="text-xs text-gray-400 font-medium tabular-nums">
                                        {svg.length.toLocaleString()} chars
                                    </span>
                                    <button
                                        type="button"
                                        onClick={() => {
                                            updateSvg(SAMPLE_SVG);
                                            setFileName('sample');
                                        }}
                                        className="min-h-11 text-xs text-primary-600 hover:text-primary-700 font-medium transition-colors cursor-pointer"
                                    >
                                        Sample
                                    </button>
                                </div>
                            </div>
                            <textarea
                                id="svg-input"
                                value={svg}
                                onChange={(e) => updateSvg(e.target.value)}
                                onDragOver={(e) => {
                                    if (e.dataTransfer.types.includes('Files')) e.preventDefault();
                                }}
                                onDrop={(e) => {
                                    const file = e.dataTransfer.files[0];
                                    if (!file) return;
                                    e.preventDefault();
                                    void loadFile(file);
                                }}
                                placeholder="Paste SVG code or drop a file here"
                                spellCheck={false}
                                className="w-full min-h-[220px] lg:min-h-[280px] p-4 text-[13px] font-mono leading-relaxed bg-surface border border-gray-300 rounded-[0.875rem] focus:ring-2 focus:ring-primary-500/20 focus:border-primary-400 focus:bg-surface outline-none transition resize-none placeholder:text-gray-400"
                            />
                        </div>

                        {/* Upload Button */}
                        <div>
                            <input
                                ref={fileInputRef}
                                type="file"
                                accept=".svg,image/svg+xml"
                                onChange={(e) => {
                                    const file = e.target.files?.[0];
                                    if (file) void loadFile(file);
                                    e.target.value = '';
                                }}
                                className="hidden"
                            />
                            <button
                                onClick={() => fileInputRef.current?.click()}
                                className="flex min-h-11 items-center gap-2 text-sm text-gray-600 hover:text-primary-600 transition-colors"
                            >
                                <UploadSimple weight="bold" className="w-4 h-4" />
                                Upload SVG file
                            </button>
                        </div>

                        {/* Options */}
                        <div className="space-y-3 pt-1 border-t border-gray-100">
                            {/* Multipass Toggle */}
                            <div className="flex items-center justify-between">
                                <div>
                                    <p className="text-sm font-medium text-gray-700">Multipass</p>
                                    <p className="text-xs text-gray-400">Optimize more than once</p>
                                </div>
                                <Switch aria-label="Multipass" checked={multipass} onCheckedChange={toggleMultipass} />
                            </div>

                            {/* Plugins Section */}
                            <div>
                                <button
                                    type="button"
                                    aria-expanded={showPlugins}
                                    onClick={() => setShowPlugins((v) => !v)}
                                    className="flex min-h-11 items-center justify-between w-full text-sm font-medium text-gray-700 hover:text-primary-600 transition-colors"
                                >
                                    <span className="flex items-center gap-2">
                                        Plugins
                                        <span className="text-xs font-normal text-gray-400">
                                            ({enabledCount}/{plugins.length} enabled)
                                        </span>
                                    </span>
                                    <CaretDown
                                        weight="bold"
                                        className={cn(
                                            'w-4 h-4 transition-transform duration-200',
                                            showPlugins && 'rotate-180',
                                        )}
                                    />
                                </button>

                                <AnimatePresence>
                                    {showPlugins && (
                                        <motion.div
                                            initial={{ opacity: 0, height: 0 }}
                                            animate={{ opacity: 1, height: 'auto' }}
                                            exit={{ opacity: 0, height: 0 }}
                                            transition={{ duration: 0.2 }}
                                            className="overflow-hidden"
                                        >
                                            <div className="pt-3 space-y-3">
                                                <div className="flex gap-2">
                                                    <button
                                                        onClick={() => setAllPlugins(true)}
                                                        className="min-h-11 text-xs text-primary-600 hover:text-primary-700 font-medium transition-colors"
                                                    >
                                                        Enable all
                                                    </button>
                                                    <span className="text-gray-300">·</span>
                                                    <button
                                                        onClick={() => setAllPlugins(false)}
                                                        className="min-h-11 text-xs text-gray-700 hover:text-ink font-medium transition-colors"
                                                    >
                                                        Disable all
                                                    </button>
                                                </div>
                                                <div className="max-h-48 overflow-y-auto space-y-1 pr-1">
                                                    {plugins.map((plugin) => (
                                                        <label
                                                            key={plugin.name}
                                                            title={plugin.description}
                                                            className="flex items-start gap-2.5 cursor-pointer group py-1"
                                                        >
                                                            <input
                                                                type="checkbox"
                                                                checked={plugin.enabled}
                                                                onChange={() => togglePlugin(plugin.name)}
                                                                className="mt-0.5 w-3.5 h-3.5 rounded text-primary-600 accent-primary cursor-pointer"
                                                            />
                                                            <div className="min-w-0">
                                                                <p className="text-xs font-medium text-gray-700 group-hover:text-primary-600 transition-colors leading-tight">
                                                                    {plugin.label}
                                                                </p>
                                                            </div>
                                                        </label>
                                                    ))}
                                                </div>
                                            </div>
                                        </motion.div>
                                    )}
                                </AnimatePresence>
                            </div>
                        </div>

                        {/* Action Buttons */}
                        <div className="flex gap-2 pt-1">
                            <Button
                                onClick={optimize}
                                disabled={isProcessing || !svg.trim()}
                                className="flex-1 bg-solid hover:bg-solid-hover text-white"
                            >
                                {isProcessing ? 'Optimizing...' : 'Optimize SVG'}
                            </Button>
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={reset}
                                className="h-11 gap-1.5 text-xs font-medium"
                            >
                                <ArrowCounterClockwise weight="bold" className="w-3.5 h-3.5" />
                                Reset
                            </Button>
                        </div>
                    </div>

                    {/* RIGHT PANEL: Output */}
                    <div className="p-5 lg:p-6 bg-gray-50/50 flex flex-col min-h-[400px]">
                        <div className="flex flex-col h-full gap-4">
                            {/* Output Header */}
                            <div className="flex items-center justify-between">
                                <div className="flex items-center gap-1 p-0.5 bg-gray-100/80 rounded-lg border border-gray-200">
                                    <button
                                        aria-pressed={previewTab === 'code'}
                                        onClick={() => setPreviewTab('code')}
                                        className={cn(
                                            'flex min-h-11 items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-full transition duration-200',
                                            previewTab === 'code'
                                                ? 'bg-solid text-white'
                                                : 'text-gray-700 hover:text-ink',
                                        )}
                                    >
                                        <Code weight="bold" className="w-3.5 h-3.5" />
                                        Code
                                    </button>
                                    <button
                                        aria-pressed={previewTab === 'preview'}
                                        onClick={() => setPreviewTab('preview')}
                                        className={cn(
                                            'flex min-h-11 items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-full transition duration-200',
                                            previewTab === 'preview'
                                                ? 'bg-solid text-white'
                                                : 'text-gray-700 hover:text-ink',
                                        )}
                                    >
                                        <Eye weight="bold" className="w-3.5 h-3.5" />
                                        Preview
                                    </button>
                                </div>

                                <div className="flex items-center gap-2">
                                    {success && (
                                        <>
                                            <span className="text-xs font-medium text-gray-700 bg-washi-deep px-2 py-0.5 rounded-md">
                                                {success.executionTime.toFixed(1)} ms
                                            </span>
                                            <span
                                                className={cn(
                                                    'text-xs font-medium px-2 py-0.5 rounded-full',
                                                    success.resultSize < success.originalSize
                                                        ? 'text-success-600 bg-success-50'
                                                        : 'text-gray-600 bg-gray-100',
                                                )}
                                            >
                                                {formatSizeChange(success.originalSize, success.resultSize)}
                                            </span>
                                        </>
                                    )}
                                </div>
                            </div>

                            {/* Output Content */}
                            <div className="flex-1 relative group">
                                <AnimatePresence mode="wait">
                                    {previewTab === 'code' ? (
                                        <motion.div
                                            key="code"
                                            initial={{ opacity: 0 }}
                                            animate={{ opacity: 1 }}
                                            exit={{ opacity: 0 }}
                                            transition={{ duration: 0.15 }}
                                            className="h-full"
                                        >
                                            <div
                                                aria-live="polite"
                                                className={cn(
                                                    'w-full h-full min-h-[280px] max-h-[560px] p-4 rounded-xl border font-mono text-[12px] leading-relaxed overflow-auto whitespace-pre-wrap break-all',
                                                    failure
                                                        ? 'bg-error-50 border-error-500/20 text-error-600'
                                                        : success
                                                          ? 'bg-surface border-gray-200 text-gray-700 shadow-soft pt-14'
                                                          : 'bg-surface/50 border-dashed border-gray-200 text-gray-500',
                                                )}
                                            >
                                                {failure ? (
                                                    <div className="flex flex-col items-center justify-center h-full gap-2 whitespace-normal">
                                                        <WarningCircle
                                                            weight="bold"
                                                            className="w-8 h-8 text-error-600 mb-2"
                                                            aria-hidden
                                                        />
                                                        <p className="font-semibold font-sans">Optimization failed</p>
                                                        <p className="text-xs font-sans">{failure}</p>
                                                    </div>
                                                ) : success ? (
                                                    success.output
                                                ) : (
                                                    <EmptyState className="h-full whitespace-normal font-sans">
                                                        {isProcessing
                                                            ? 'Optimizing...'
                                                            : 'Paste SVG, then choose Optimize'}
                                                    </EmptyState>
                                                )}
                                            </div>

                                            {success && (
                                                <div className="absolute top-3 right-3 flex gap-2">
                                                    <Button
                                                        size="sm"
                                                        variant="outline"
                                                        onClick={handleDownload}
                                                        className="h-11 gap-1.5 text-xs font-medium border-gray-200 bg-surface hover:bg-gray-50 transition"
                                                    >
                                                        <DownloadSimple weight="bold" className="w-3.5 h-3.5" />
                                                        Download
                                                    </Button>
                                                    <Button
                                                        size="sm"
                                                        variant="outline"
                                                        onClick={handleCopy}
                                                        className={cn(
                                                            'h-11 gap-1.5 text-xs font-medium border-gray-200 bg-surface hover:bg-primary-50 hover:border-primary-200 hover:text-primary-700 transition',
                                                            copied &&
                                                                'text-success-600 border-success-500 bg-success-50',
                                                        )}
                                                    >
                                                        {copied ? (
                                                            <Check weight="bold" className="w-3.5 h-3.5" />
                                                        ) : (
                                                            <Copy weight="bold" className="w-3.5 h-3.5" />
                                                        )}
                                                        {copied ? 'Copied' : 'Copy'}
                                                    </Button>
                                                </div>
                                            )}
                                        </motion.div>
                                    ) : (
                                        <motion.div
                                            key="preview"
                                            initial={{ opacity: 0 }}
                                            animate={{ opacity: 1 }}
                                            exit={{ opacity: 0 }}
                                            transition={{ duration: 0.15 }}
                                            className="h-full"
                                        >
                                            <div className="w-full min-h-[280px] rounded-xl border border-gray-200 bg-surface overflow-hidden">
                                                {success &&
                                                originalPreviewUrl &&
                                                outputPreviewUrl &&
                                                originalSize &&
                                                outputSize ? (
                                                    <div className="p-3">
                                                        <CompareView
                                                            before={originalPreviewUrl}
                                                            after={outputPreviewUrl}
                                                            width={originalSize.width}
                                                            height={originalSize.height}
                                                            zoom="fit"
                                                            beforeAlt="Original SVG preview"
                                                            afterAlt="Optimized SVG preview"
                                                            checkerboard
                                                        />
                                                    </div>
                                                ) : success ? (
                                                    <div className="grid grid-cols-2 h-full divide-x divide-gray-100">
                                                        <div className="p-4 flex flex-col items-center gap-3">
                                                            <p className="text-xs font-semibold text-gray-500">
                                                                Before
                                                            </p>
                                                            <SvgImage
                                                                key={originalPreviewUrl}
                                                                src={originalPreviewUrl}
                                                                label="Original SVG preview"
                                                            />
                                                        </div>
                                                        <div className="p-4 flex flex-col items-center gap-3">
                                                            <p className="text-xs font-semibold text-primary-600">
                                                                After
                                                            </p>
                                                            <SvgImage
                                                                key={outputPreviewUrl}
                                                                src={outputPreviewUrl}
                                                                label="Optimized SVG preview"
                                                            />
                                                        </div>
                                                    </div>
                                                ) : svg ? (
                                                    <div className="p-4 flex flex-col items-center gap-3 min-h-[280px] justify-center">
                                                        <SvgImage
                                                            key={originalPreviewUrl}
                                                            src={originalPreviewUrl}
                                                            label="SVG preview"
                                                        />
                                                    </div>
                                                ) : (
                                                    <EmptyState className="min-h-[280px]">No SVG to preview</EmptyState>
                                                )}
                                            </div>
                                        </motion.div>
                                    )}
                                </AnimatePresence>
                            </div>

                            {/* Stats Footer */}
                            {success && (
                                <div className="pt-4 border-t border-gray-100">
                                    <div className="grid grid-cols-4 gap-4">
                                        <div className="text-center">
                                            <p className="text-xs text-gray-400 font-medium mb-1">Original</p>
                                            <p className="text-sm font-semibold text-gray-700">
                                                {formatBytes(success.originalSize)}
                                            </p>
                                        </div>
                                        <div className="text-center">
                                            <p className="text-xs text-gray-400 font-medium mb-1">Optimized</p>
                                            <p className="text-sm font-semibold text-primary-600">
                                                {formatBytes(success.resultSize)}
                                            </p>
                                        </div>
                                        <div className="text-center">
                                            <p className="text-xs text-gray-400 font-medium mb-1">Difference</p>
                                            <p className="text-sm font-semibold text-success-600">
                                                {formatBytes(Math.abs(success.originalSize - success.resultSize))}
                                            </p>
                                        </div>
                                        <div className="text-center">
                                            <p className="text-xs text-gray-400 font-medium mb-1">Change</p>
                                            <p className="text-sm font-semibold text-success-600">
                                                {formatSizeChange(success.originalSize, success.resultSize)}
                                            </p>
                                        </div>
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
