'use client';

import { useState, useEffect } from 'react';
import { useJsonFormatter } from '@/features/json-formatter/hooks/use-json-formatter';
import { BracketsCurly, CornersIn, Graph, CodeSimple } from '@phosphor-icons/react/dist/ssr';
import { cn } from '@/lib/utils';
import { JsonInputPanel } from '@/features/json-formatter/components/json-input-panel';
import { JsonOutputPanel } from '@/features/json-formatter/components/json-output-panel';

export default function JsonFormatterClient() {
    const {
        options,
        result,
        stats,
        isFormatting,
        validationError,
        updateOption,
        format,
        minify,
        reset,
        loadSample,
    } = useJsonFormatter();

    const [activeTab, setActiveTab] = useState<'format' | 'minify' | 'graph' | 'typescript'>('format');

    // Instant gratification: Auto-format on option change if not empty
    useEffect(() => {
        if (options.json.trim()) {
            const timer = setTimeout(() => {
                if (activeTab === 'format') {
                    format();
                } else if (activeTab === 'minify') {
                    minify();
                }
            }, 300);
            return () => clearTimeout(timer);
        }
    }, [options.json, options.indentSize, options.indentType, options.sortKeys, activeTab, format, minify]);

    const handleDownload = () => {
        if (!result?.formatted) return;

        const blob = new Blob([result.formatted], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'formatted.json';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    };

    return (
        <div className="w-full">
            {/* Tab Switcher */}
            <div className="grid grid-cols-2 gap-1 p-1 bg-washi-deep rounded-3xl mb-6 w-full sm:flex sm:rounded-full">
                <button aria-pressed={activeTab === 'format'}
                    onClick={() => setActiveTab('format')}
                    className={cn(
                        "flex-1 min-h-11 flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-full transition duration-200 cursor-pointer",
                        activeTab === 'format'
                            ? "bg-ink text-white"
                            : "text-gray-700 hover:bg-white"
                    )}
                >
                    <BracketsCurly className="w-4 h-4"  weight="duotone"/>
                    Format & Beautify
                </button>
                <button aria-pressed={activeTab === 'minify'}
                    onClick={() => setActiveTab('minify')}
                    className={cn(
                        "flex-1 min-h-11 flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-full transition duration-200 cursor-pointer",
                        activeTab === 'minify'
                            ? "bg-ink text-white"
                            : "text-gray-700 hover:bg-white"
                    )}
                >
                    <CornersIn className="w-4 h-4" />
                    Minify / Compact
                </button>
                <button aria-pressed={activeTab === 'graph'}
                    onClick={() => setActiveTab('graph')}
                    className={cn(
                        "flex-1 min-h-11 flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-full transition duration-200 cursor-pointer",
                        activeTab === 'graph'
                            ? "bg-ink text-white"
                            : "text-gray-700 hover:bg-white"
                    )}
                >
                    <Graph className="w-4 h-4"  weight="duotone"/>
                    Tree View
                </button>
                <button aria-pressed={activeTab === 'typescript'}
                    onClick={() => setActiveTab('typescript')}
                    className={cn(
                        "flex-1 min-h-11 flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-full transition duration-200 cursor-pointer",
                        activeTab === 'typescript'
                            ? "bg-ink text-white"
                            : "text-gray-700 hover:bg-white"
                    )}
                >
                    <CodeSimple className="w-4 h-4" />
                    TypeScript
                </button>
            </div>

            <div className="panel overflow-hidden">
                <div className="grid lg:grid-cols-2 gap-0">
                    <JsonInputPanel
                        options={options}
                        updateOption={updateOption}
                        validationError={validationError}
                        activeTab={activeTab}
                        onFormat={format}
                        onMinify={minify}
                        onReset={reset}
                        onLoadSample={loadSample}
                    />
                    <JsonOutputPanel
                        options={options}
                        result={result}
                        stats={stats}
                        isFormatting={isFormatting}
                        activeTab={activeTab}
                        onDownload={handleDownload}
                    />
                </div>
            </div>
        </div>
    );
}
