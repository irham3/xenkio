'use client';

import { useState } from 'react';
import { useJsMinifier } from '../hooks/use-js-minifier';
import { INDENT_SIZES, SAMPLE_JS } from '../constants';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Copy, Check, CaretDown, Lightning, CodeSimple, CornersIn, ArrowCounterClockwise, FileCode, DownloadSimple, WarningCircle, Sparkle } from '@phosphor-icons/react/dist/ssr';
import { cn } from '@/lib/utils';
import { motion, AnimatePresence } from 'framer-motion';

type TabMode = 'minify' | 'beautify';

export function JsMinifier() {
  const {
    options,
    result,
    stats,
    isProcessing,
    updateOption,
    minify,
    beautify,
    reset,
    loadSample,
  } = useJsMinifier();

  const [copied, setCopied] = useState(false);
  const [activeTab, setActiveTab] = useState<TabMode>('minify');

  const handleCopy = () => {
    if (result?.output) {
      navigator.clipboard.writeText(result.output);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleDownload = () => {
    if (!result?.output) return;

    const blob = new Blob([result.output], { type: 'application/javascript' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = activeTab === 'minify' ? 'minified.js' : 'beautified.js';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleAction = () => {
    if (activeTab === 'minify') {
      minify();
    } else {
      beautify();
    }
  };

  return (
    <div className="w-full">
      {/* Tab Switcher */}
      <div className="flex items-center gap-1 p-1 bg-gray-100/80 rounded-xl mb-6 w-full border border-gray-200">
        <button
          onClick={() => {
            setActiveTab('minify');
            minify();
          }}
          className={cn(
            "flex-1 flex items-center justify-center gap-2 px-4 py-2 text-sm font-medium rounded-lg transition-all duration-200",
            activeTab === 'minify'
              ? "bg-white text-primary-600 shadow-sm border border-gray-100"
              : "text-gray-500 hover:text-gray-700 hover:bg-gray-200/50"
          )}
        >
          <CornersIn className="w-4 h-4" />
          Minify
        </button>
        <button
          onClick={() => {
            setActiveTab('beautify');
            beautify();
          }}
          className={cn(
            "flex-1 flex items-center justify-center gap-2 px-4 py-2 text-sm font-medium rounded-lg transition-all duration-200",
            activeTab === 'beautify'
              ? "bg-white text-primary-600 shadow-sm border border-gray-100"
              : "text-gray-500 hover:text-gray-700 hover:bg-gray-200/50"
          )}
        >
          <CodeSimple className="w-4 h-4" />
          Beautify
        </button>
      </div>

      {/* Main Tool Area */}
      <div className="bg-white rounded-2xl border border-gray-200 overflow-hidden shadow-soft">
        <div className="grid lg:grid-cols-2 gap-0">

          {/* LEFT PANEL: Input & Options */}
          <div className="p-5 lg:p-6 border-b lg:border-b-0 lg:border-r border-gray-100 bg-white">
            <div className="space-y-5">
              {/* JS Input */}
              <div className="space-y-2">
                <div className="flex items-baseline justify-between">
                  <Label htmlFor="js-input" className="text-sm font-semibold text-gray-800">
                    JavaScript Input
                  </Label>
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-gray-400 font-medium tabular-nums">
                      {options.js.length.toLocaleString()} chars
                    </span>
                    <button
                      onClick={() => loadSample(SAMPLE_JS)}
                      className="text-xs text-primary-600 hover:text-primary-700 font-medium flex items-center gap-1 transition-colors"
                    >
                      <Sparkle className="w-3 h-3"  weight="duotone"/>
                      Load Sample
                    </button>
                  </div>
                </div>
                <textarea
                  id="js-input"
                  value={options.js}
                  onChange={(e) => updateOption('js', e.target.value)}
                  placeholder="Paste your JavaScript code here..."
                  spellCheck={false}
                  className="w-full min-h-[200px] lg:min-h-[280px] p-4 text-[13px] font-mono leading-relaxed bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-primary-500/20 focus:border-primary-400 focus:bg-white outline-none transition-all resize-none placeholder:text-gray-400"
                />
              </div>

              {/* Beautify Options */}
              <AnimatePresence mode="wait">
                {activeTab === 'beautify' && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    transition={{ duration: 0.2 }}
                  >
                    <div className="pt-4 border-t border-gray-100 space-y-4">
                      <div className="space-y-2">
                        <Label className="text-sm font-medium text-gray-700">Indent Size</Label>
                        <div className="relative">
                          <select
                            value={options.indentSize}
                            onChange={(e) => {
                              const size = INDENT_SIZES.find((s) => String(s.id) === e.target.value);
                              if (size) updateOption('indentSize', size.id);
                            }}
                            className="w-full appearance-none bg-gray-50 border border-gray-200 text-gray-900 text-sm rounded-xl focus:ring-primary-500 focus:border-primary-500 block p-2.5 pr-10 outline-none transition-all hover:bg-gray-100 cursor-pointer"
                          >
                            {INDENT_SIZES.map((size) => (
                              <option key={size.id} value={size.id}>
                                {size.label} spaces
                              </option>
                            ))}
                          </select>
                          <CaretDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500 pointer-events-none"  weight="duotone"/>
                        </div>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Action Buttons */}
              <div className="flex gap-2 pt-2">
                <Button
                  onClick={handleAction}
                  disabled={isProcessing || !options.js.trim()}
                  className="flex-1 bg-primary-600 hover:bg-primary-700 text-white shadow-sm transition-all"
                >
                  {isProcessing ? (
                    <>
                      <Lightning className="w-4 h-4 mr-2 animate-pulse"  weight="duotone"/>
                      {activeTab === 'minify' ? 'Minifying...' : 'Beautifying...'}
                    </>
                  ) : (
                    <>
                      <Lightning className="w-4 h-4 mr-2"  weight="duotone"/>
                      {activeTab === 'minify' ? 'Minify JS' : 'Beautify JS'}
                    </>
                  )}
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={reset}
                  className="h-9 gap-1.5 text-xs font-medium border-gray-200 hover:bg-gray-100"
                >
                  <ArrowCounterClockwise className="w-3.5 h-3.5"  weight="duotone"/>
                  Reset
                </Button>
              </div>
            </div>
          </div>

          {/* RIGHT PANEL: Output */}
          <div className="p-5 lg:p-6 bg-gray-50/50 flex flex-col min-h-[400px]">
            <div className="flex flex-col h-full">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-semibold text-gray-800">
                  {activeTab === 'minify' ? 'Minified JS' : 'Beautified JS'}
                </h3>
                <div className="flex items-center gap-2">
                  {result?.executionTime !== undefined && !result.error && result.output && (
                    <span className="flex items-center gap-1.5 text-[11px] font-medium text-primary-600 bg-primary-50 px-2 py-0.5 rounded-full">
                      <Lightning className="w-3 h-3"  weight="duotone"/>
                      {result.executionTime.toFixed(1)}ms
                    </span>
                  )}
                  {stats && result?.output && (
                    <span className={cn(
                      "text-[11px] font-medium px-2 py-0.5 rounded-full",
                      stats.sizeDiff > 0
                        ? "text-amber-600 bg-amber-50"
                        : stats.sizeDiff < 0
                          ? "text-success-600 bg-success-50"
                          : "text-gray-600 bg-gray-100"
                    )}>
                      {stats.sizeDiff > 0 ? '+' : ''}{stats.sizeDiff.toLocaleString()} bytes
                    </span>
                  )}
                </div>
              </div>

              <div className="flex-1 relative group">
                <div className={cn(
                  "w-full h-full min-h-[280px] p-4 rounded-xl border font-mono text-[12px] leading-relaxed overflow-auto transition-all duration-300 whitespace-pre",
                  isProcessing
                    ? "bg-white border-primary-200 text-gray-400"
                    : result?.error
                      ? "bg-error-50 border-error-200 text-error-600"
                      : result?.output
                        ? "bg-white border-gray-200 text-gray-700 shadow-sm"
                        : "bg-white/50 border-dashed border-gray-200 text-gray-400"
                )}>
                  {isProcessing ? (
                    <div className="flex flex-col items-center justify-center h-full gap-3 text-gray-400">
                      <span className="relative flex h-3 w-3">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary-400 opacity-75"></span>
                        <span className="relative inline-flex rounded-full h-3 w-3 bg-primary-500"></span>
                      </span>
                      <span className="text-xs font-medium">
                        {activeTab === 'minify' ? 'Minifying...' : 'Beautifying...'}
                      </span>
                    </div>
                  ) : result?.error ? (
                    <div className="flex flex-col items-center justify-center h-full gap-2">
                      <WarningCircle className="w-8 h-8 text-error-400 mb-2"  weight="duotone"/>
                      <p className="font-semibold font-sans">Processing Failed</p>
                      <p className="text-xs opacity-80 font-sans">{result.error}</p>
                    </div>
                  ) : result?.output ? (
                    result.output
                  ) : (
                    <div className="flex flex-col items-center justify-center h-full gap-2 opacity-50">
                      <FileCode className="w-8 h-8 text-gray-300"  weight="duotone"/>
                      <p className="font-sans">Paste JavaScript and click {activeTab === 'minify' ? 'Minify' : 'Beautify'}...</p>
                    </div>
                  )}
                </div>

                {/* Action Buttons */}
                {result?.output && !result.error && (
                  <div className="absolute top-3 right-3 flex gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={handleDownload}
                      className="h-8 gap-1.5 text-xs font-medium border-gray-200 bg-white hover:bg-gray-50 transition-all"
                    >
                      <DownloadSimple className="w-3.5 h-3.5"  weight="duotone"/>
                      Download
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={handleCopy}
                      className={cn(
                        "h-8 gap-1.5 text-xs font-medium border-gray-200 bg-white hover:bg-primary-50 hover:border-primary-200 hover:text-primary-700 transition-all",
                        copied && "text-success-600 border-success-500 bg-success-50"
                      )}
                    >
                      {copied ? <Check className="w-3.5 h-3.5"  weight="duotone"/> : <Copy className="w-3.5 h-3.5"  weight="duotone"/>}
                      {copied ? 'Copied' : 'Copy'}
                    </Button>
                  </div>
                )}
              </div>

              {/* Stats Footer */}
              {stats && result?.output && !result.error && (
                <div className="mt-4 pt-4 border-t border-gray-100">
                  <div className="grid grid-cols-4 gap-4">
                    <div className="text-center">
                      <p className="text-[10px] text-gray-400 uppercase tracking-wider font-medium mb-1">Original</p>
                      <p className="text-sm font-semibold text-gray-700">{stats.originalLines} lines</p>
                    </div>
                    <div className="text-center">
                      <p className="text-[10px] text-gray-400 uppercase tracking-wider font-medium mb-1">Result</p>
                      <p className="text-sm font-semibold text-gray-700">{stats.resultLines} lines</p>
                    </div>
                    <div className="text-center">
                      <p className="text-[10px] text-gray-400 uppercase tracking-wider font-medium mb-1">Original Size</p>
                      <p className="text-sm font-semibold text-gray-700">{(stats.originalSize / 1024).toFixed(2)} KB</p>
                    </div>
                    <div className="text-center">
                      <p className="text-[10px] text-gray-400 uppercase tracking-wider font-medium mb-1">New Size</p>
                      <p className="text-sm font-semibold text-gray-700">{(stats.resultSize / 1024).toFixed(2)} KB</p>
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
