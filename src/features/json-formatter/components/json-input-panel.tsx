'use client';

import { Sparkle, WarningCircle, CaretDown, SortDescending, Lightning } from '@phosphor-icons/react/dist/ssr';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';
import { motion, AnimatePresence } from 'framer-motion';
import { HIGHLIGHT_LIMIT, INDENT_SIZES, INDENT_TYPES, SAMPLE_JSON } from '../constants';
import { type JsonFormatterOptions } from '../types';
import { ClearButton } from '@/components/shared';
import { useRef } from 'react';
import { JsonHighlighter } from '@/components/shared/json-highlighter';

interface JsonInputPanelProps {
    options: JsonFormatterOptions;
    updateOption: <K extends keyof JsonFormatterOptions>(key: K, value: JsonFormatterOptions[K]) => void;
    validationError: string | null;
    activeTab: 'format' | 'minify' | 'graph' | 'typescript';
    onFormat: () => void;
    onMinify: () => void;
    onReset: () => void;
    onLoadSample: (json: string) => void;
}

export function JsonInputPanel({
    options,
    updateOption,
    validationError,
    activeTab,
    onFormat,
    onMinify,
    onReset,
    onLoadSample
}: JsonInputPanelProps) {
    const textareaRef = useRef<HTMLTextAreaElement>(null);
    const highlightRef = useRef<HTMLDivElement>(null);

    const highlighted = options.json.length > 0 && options.json.length <= HIGHLIGHT_LIMIT;

    const handleScroll = () => {
        if (textareaRef.current && highlightRef.current) {
            highlightRef.current.scrollTop = textareaRef.current.scrollTop;
            highlightRef.current.scrollLeft = textareaRef.current.scrollLeft;
        }
    };

    const sharedClass = "w-full min-h-[350px] p-4 text-[13px] font-mono leading-relaxed bg-transparent border-0 outline-none resize-none whitespace-pre-wrap break-all";

    return (
        <div className="p-5 lg:p-6 border-b lg:border-b-0 lg:border-r border-gray-100 bg-white">
            <div className="space-y-5">
                <div className="space-y-2">
                    <div className="flex items-baseline justify-between">
                        <Label htmlFor="json-input" className="text-sm font-bold text-gray-900">
                            JSON Input
                        </Label>
                        <button
                            onClick={() => onLoadSample(SAMPLE_JSON)}
                            className="text-xs text-primary-600 hover:text-primary-700 font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
                        >
                            <Sparkle className="w-3.5 h-3.5"  weight="duotone"/>
                            Load Sample Data
                        </button>
                    </div>
                    <div className={cn(
                        "relative w-full h-[350px] bg-gray-50 border rounded-xl overflow-hidden focus-within:ring-4 focus-within:ring-primary-500/10 focus-within:border-primary-500 focus-within:bg-white transition-all",
                        validationError ? "border-red-200 focus-within:border-red-400 focus-within:ring-red-500/10" : "border-gray-200"
                    )}>
                        {/* Highlight Layer (Visual) */}
                        <div
                            ref={highlightRef}
                            className={cn(sharedClass, "absolute inset-0 z-20 text-transparent overflow-hidden pointer-events-none select-none")}
                            aria-hidden="true"
                        >
                            {highlighted && <JsonHighlighter json={options.json} />}
                        </div>

                        {/* Editor Layer (Input) */}
                        <textarea
                            ref={textareaRef}
                            id="json-input"
                            value={options.json}
                            onScroll={handleScroll}
                            onChange={(e) => updateOption('json', e.target.value)}
                            placeholder='Paste your JSON content here... (e.g. {"name": "Xenkio"})'
                            spellCheck={false}
                            className={cn(
                                sharedClass,
                                "absolute inset-0 z-10 caret-gray-900 focus:ring-0",
                                highlighted
                                    ? "text-transparent placeholder:text-gray-400"
                                    : "text-gray-900 placeholder:text-gray-400"
                            )}
                        />
                    </div>

                    <AnimatePresence>
                        {validationError && (
                            <motion.div
                                initial={{ opacity: 0, y: -10 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0, y: -10 }}
                                className="flex items-start gap-2.5 p-3 bg-red-50 rounded-xl border border-red-100"
                            >
                                <WarningCircle className="w-4 h-4 text-red-500 shrink-0 mt-0.5"  weight="duotone"/>
                                <p className="text-xs text-red-700 leading-normal font-medium">{validationError}</p>
                            </motion.div>
                        )}
                    </AnimatePresence>
                </div>

                {activeTab === 'format' && (
                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <Label className="text-xs font-bold text-gray-500 uppercase tracking-wider">Indent Type</Label>
                            <div className="relative">
                                <select
                                    value={options.indentType}
                                    onChange={(e) => {
                                        const type = INDENT_TYPES.find((t) => t.id === e.target.value);
                                        if (type) updateOption('indentType', type.id);
                                    }}
                                    className="w-full appearance-none bg-gray-50 border border-gray-200 text-gray-900 text-sm font-medium rounded-xl focus:ring-4 focus:ring-primary-500/10 focus:border-primary-500 block p-3 pr-10 outline-none transition-all cursor-pointer hover:bg-gray-100"
                                >
                                    {INDENT_TYPES.map((type) => (
                                        <option key={type.id} value={type.id}>{type.label}</option>
                                    ))}
                                </select>
                                <CaretDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none"  weight="duotone"/>
                            </div>
                        </div>
                        <div className="space-y-2">
                            <Label className="text-xs font-bold text-gray-500 uppercase tracking-wider">Indent Size</Label>
                            <div className="relative">
                                <select
                                    value={options.indentSize}
                                    onChange={(e) => {
                                        const size = INDENT_SIZES.find((s) => String(s.id) === e.target.value);
                                        if (size) updateOption('indentSize', size.id);
                                    }}
                                    className="w-full appearance-none bg-gray-50 border border-gray-200 text-gray-900 text-sm font-medium rounded-xl focus:ring-4 focus:ring-primary-500/10 focus:border-primary-500 block p-3 pr-10 outline-none transition-all cursor-pointer hover:bg-gray-100"
                                >
                                    {INDENT_SIZES.map((size) => (
                                        <option key={size.id} value={size.id}>{size.label}</option>
                                    ))}
                                </select>
                                <CaretDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none"  weight="duotone"/>
                            </div>
                        </div>
                    </div>
                )}

                <div className="flex items-center justify-between p-4 bg-gray-50 rounded-xl border border-gray-100">
                    <div className="flex items-center gap-3">
                        <SortDescending className="w-5 h-5 text-gray-400" />
                        <div>
                            <Label htmlFor="sort-keys" className="text-sm font-bold text-gray-800 cursor-pointer">Sort Alphabetically</Label>
                            <p className="text-[11px] text-gray-500 font-medium">Reorder keys in A-Z order</p>
                        </div>
                    </div>
                    <button
                        id="sort-keys"
                        role="switch"
                        aria-checked={options.sortKeys}
                        onClick={() => updateOption('sortKeys', !options.sortKeys)}
                        className={cn(
                            "relative inline-flex h-6 w-11 items-center rounded-full transition-colors cursor-pointer",
                            options.sortKeys ? "bg-primary-600" : "bg-gray-300"
                        )}
                    >
                        <span
                            className={cn(
                                "inline-block h-4 w-4 transform rounded-full bg-white transition-transform shadow-sm",
                                options.sortKeys ? "translate-x-6" : "translate-x-1"
                            )}
                        />
                    </button>
                </div>

                <div className="flex gap-3">
                    <ClearButton onClick={onReset} className="px-6 h-12 border-gray-200" variant="outline" />
                    {activeTab !== 'graph' && activeTab !== 'typescript' && (
                        <Button
                            onClick={activeTab === 'format' ? onFormat : onMinify}
                            disabled={!options.json.trim()}
                            className="flex-1 h-12 bg-primary-600 hover:bg-primary-700 text-white font-bold shadow-lg shadow-primary-500/20 cursor-pointer"
                        >
                            <Lightning className="w-4 h-4 mr-2"  weight="duotone"/>
                            {activeTab === 'format' ? 'Apply Formatting' : 'Apply Minification'}
                        </Button>
                    )}
                </div>
            </div>
        </div>
    );
}
