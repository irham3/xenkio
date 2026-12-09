'use client';

import { useEffect } from 'react';
import { useYamlValidator } from '../hooks/use-yaml-validator';
import { YamlValidatorMode } from '../types';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';
import {
    ArrowsLeftRight,
    BracketsCurly,
    CheckCircle,
    Copy,
    DownloadSimple,
    FileCode,
    Trash,
    WarningCircle,
    XCircle,
} from '@phosphor-icons/react/dist/ssr';

const TABS: { id: YamlValidatorMode; label: string; icon: React.ReactNode; inputLabel: string; outputLabel: string }[] =
    [
        {
            id: 'validate',
            label: 'Validate & format',
            icon: <CheckCircle weight="bold" className="w-4 h-4" />,
            inputLabel: 'Input YAML',
            outputLabel: 'Formatted YAML',
        },
        {
            id: 'yaml-to-json',
            label: 'YAML → JSON',
            icon: <ArrowsLeftRight weight="bold" className="w-4 h-4" />,
            inputLabel: 'Input YAML',
            outputLabel: 'Output JSON',
        },
        {
            id: 'json-to-yaml',
            label: 'JSON → YAML',
            icon: <BracketsCurly weight="bold" className="w-4 h-4" />,
            inputLabel: 'Input JSON',
            outputLabel: 'Output YAML',
        },
    ];

export function YamlValidatorTool() {
    const { state, result, setInput, setMode, process, reset, loadSample } = useYamlValidator();

    const activeTab = TABS.find((t) => t.id === state.mode) ?? TABS[0];

    // Auto-process on input change
    useEffect(() => {
        if (!state.input.trim()) return;
        // Large documents wait for a longer pause in typing.
        const timer = setTimeout(() => process(), state.input.length > 200_000 ? 800 : 150);
        return () => clearTimeout(timer);
    }, [state.input, state.mode, process]);

    const handleCopy = async () => {
        if (!result?.output) return;
        try {
            await navigator.clipboard.writeText(result.output);
            toast.success('Copied to clipboard');
        } catch {
            toast.error('Failed to copy');
        }
    };

    const handleDownload = () => {
        if (!result?.output) return;
        const ext = state.mode === 'yaml-to-json' ? 'json' : 'yaml';
        const mimeType = state.mode === 'yaml-to-json' ? 'application/json' : 'text/yaml';
        const blob = new Blob([result.output], { type: mimeType });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `output-${Date.now()}.${ext}`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    };

    const validationBadge = () => {
        if (!state.input.trim()) return null;
        if (!result) return null;
        if (result.isValid) {
            return (
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-success-700 bg-success-50 border border-success-100 px-2.5 py-1 rounded-full">
                    <CheckCircle weight="bold" className="w-3.5 h-3.5" />
                    Valid
                    {result.documentCount !== undefined && result.documentCount > 1 && (
                        <span className="text-success-600">· {result.documentCount} docs</span>
                    )}
                </span>
            );
        }
        return (
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-error-600 bg-error-50 border border-error-500/40 px-2.5 py-1 rounded-full">
                <XCircle weight="bold" className="w-3.5 h-3.5" />
                Invalid
            </span>
        );
    };

    return (
        <div className="w-full space-y-4">
            {/* Tab Switcher */}
            <div className="flex items-center gap-1 p-1 bg-washi-deep rounded-full">
                {TABS.map((tab) => (
                    <button
                        key={tab.id}
                        type="button"
                        aria-pressed={state.mode === tab.id}
                        aria-label={tab.label}
                        onClick={() => setMode(tab.id)}
                        className={cn(
                            'flex-1 min-h-11 flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-full transition duration-200 cursor-pointer',
                            state.mode === tab.id ? 'bg-solid text-white' : 'text-gray-700 hover:bg-surface',
                        )}
                    >
                        {tab.icon}
                        <span className="hidden sm:inline">{tab.label}</span>
                        <span className="sm:hidden">{tab.label.split(' ')[0]}</span>
                    </button>
                ))}
            </div>

            {/* Editor Area */}
            <div className="panel overflow-hidden">
                <div className="grid lg:grid-cols-2 gap-0">
                    {/* Input Panel */}
                    <div className="flex flex-col h-[480px] relative border-b lg:border-b-0 lg:border-r border-gray-100">
                        <div className="flex items-center justify-between px-4 py-2.5 bg-gray-50 border-b border-gray-100">
                            <div className="flex items-center gap-2">
                                <FileCode weight="bold" className="w-3.5 h-3.5 text-gray-400" />
                                <span className="text-xs font-semibold text-gray-500 ">{activeTab.inputLabel}</span>
                            </div>
                            <div className="flex items-center gap-1">
                                {validationBadge()}
                                <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={loadSample}
                                    className="text-xs text-gray-700 hover:text-ink h-11 px-2"
                                >
                                    Sample
                                </Button>
                                <Button
                                    variant="ghost"
                                    size="icon"
                                    onClick={reset}
                                    title="Clear"
                                    aria-label="Clear input"
                                    className="h-11 w-11 text-gray-500 hover:text-error-600 hover:bg-error-50"
                                >
                                    <Trash weight="bold" className="w-3.5 h-3.5" />
                                </Button>
                            </div>
                        </div>
                        <Textarea
                            aria-label={activeTab.inputLabel}
                            value={state.input}
                            onChange={(e) => setInput(e.target.value)}
                            placeholder={
                                state.mode === 'json-to-yaml' ? 'Paste your JSON here...' : 'Paste your YAML here...'
                            }
                            className="flex-1 w-full h-full resize-none border-none focus-visible:ring-0 p-4 font-mono text-sm leading-relaxed text-ink bg-transparent"
                            spellCheck={false}
                        />

                        {/* Error overlay */}
                        {result && !result.isValid && result.error && (
                            <div
                                role="alert"
                                className="absolute bottom-3 left-3 right-3 bg-error-50 border border-error-500/40 rounded-xl p-3 shadow-soft animate-in fade-in slide-in-from-bottom-2"
                            >
                                <div className="flex items-start gap-2">
                                    <WarningCircle weight="bold" className="w-4 h-4 text-error-600 shrink-0 mt-0.5" />
                                    <div className="min-w-0">
                                        <p className="text-xs font-semibold text-error-600">
                                            {result.error.line !== undefined
                                                ? `Error at line ${result.error.line}, col ${result.error.column ?? '?'}`
                                                : 'Parse error'}
                                        </p>
                                        <p className="text-xs text-error-600 mt-0.5 leading-relaxed break-words">
                                            {result.error.message
                                                .replace(/^YAMLException:\s*/, '')
                                                .replace(/\n[\s\S]*/g, '')}
                                        </p>
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>

                    {/* Output Panel */}
                    <div className="flex flex-col h-[480px] theme-fixed bg-ink">
                        <div className="flex items-center justify-between px-4 py-2.5 bg-white/5 border-b border-white/10">
                            <div className="flex items-center gap-2">
                                <div className="absolute top-0 left-0 right-0 h-0.5 bg-primary pointer-events-none" />
                                <span className="text-xs font-semibold text-gray-400 ">{activeTab.outputLabel}</span>
                                {result?.executionTime !== undefined && (
                                    <span className="text-xs text-gray-600 font-mono">
                                        {result.executionTime.toFixed(1)}ms
                                    </span>
                                )}
                            </div>
                            <div className="flex items-center gap-1">
                                <Button
                                    size="icon"
                                    variant="ghost"
                                    onClick={handleCopy}
                                    disabled={!result?.output}
                                    className="h-11 w-11 text-gray-500 hover:text-white hover:bg-gray-700 rounded"
                                    title="Copy output"
                                    aria-label="Copy output"
                                >
                                    <Copy weight="bold" className="w-3.5 h-3.5" />
                                </Button>
                                <Button
                                    size="icon"
                                    variant="ghost"
                                    onClick={handleDownload}
                                    disabled={!result?.output}
                                    className="h-11 w-11 text-gray-500 hover:text-white hover:bg-gray-700 rounded"
                                    title="Download output"
                                    aria-label="Download output"
                                >
                                    <DownloadSimple weight="bold" className="w-3.5 h-3.5" />
                                </Button>
                            </div>
                        </div>
                        {result?.warnings && result.warnings.length > 0 && (
                            <ul
                                role="status"
                                className="px-4 py-2 space-y-1 border-b border-gray-700 text-xs text-amber-300"
                            >
                                {result.warnings.map((warning) => (
                                    <li key={warning}>{warning}</li>
                                ))}
                            </ul>
                        )}
                        <Textarea
                            aria-label={activeTab.outputLabel}
                            value={result?.output ?? ''}
                            readOnly
                            placeholder="Result will appear here..."
                            className="flex-1 w-full h-full resize-none border-none focus-visible:ring-0 p-4 font-mono text-sm leading-relaxed text-success-600 bg-transparent placeholder:text-gray-300 selection:bg-solid-hover selection:text-white"
                            spellCheck={false}
                        />
                    </div>
                </div>
            </div>
        </div>
    );
}
