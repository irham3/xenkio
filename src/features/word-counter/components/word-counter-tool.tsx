'use client';

import { useState, useCallback, useMemo, useDeferredValue } from 'react';
import { Copy, Check, Trash, TextT, FileText, Clock, ChartBar } from '@phosphor-icons/react/dist/ssr';
import { toast } from 'sonner';
import { computeStats, computeTopWords } from '../lib/text-stats';

export function WordCounterTool() {
  const [text, setText] = useState('');
  const [copied, setCopied] = useState(false);
  const deferredText = useDeferredValue(text);
  const stats = useMemo(() => computeStats(deferredText), [deferredText]);
  const topWords = useMemo(() => computeTopWords(deferredText, 10), [deferredText]);

  const handleCopy = useCallback(async () => {
    if (!text) {
      toast.error('Nothing to copy');
      return;
    }
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      toast.success('Text copied to clipboard');
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error('Failed to copy text');
    }
  }, [text]);

  const handleClear = useCallback(() => {
    setText('');
    toast.success('Text cleared');
  }, []);

  return (
    <div className="space-y-6">
      {/* Stats Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <StatCard label="Words" value={stats.words} icon={<TextT className="h-4 w-4"  weight="duotone"/>} />
        <StatCard label="Characters" value={stats.characters} icon={<FileText className="h-4 w-4"  weight="duotone"/>} />
        <StatCard label="No Spaces" value={stats.charactersNoSpaces} icon={<FileText className="h-4 w-4"  weight="duotone"/>} />
        <StatCard label="Sentences" value={stats.sentences} icon={<TextT className="h-4 w-4"  weight="duotone"/>} />
        <StatCard label="Paragraphs" value={stats.paragraphs} icon={<FileText className="h-4 w-4"  weight="duotone"/>} />
        <StatCard label="Lines" value={stats.lines} icon={<FileText className="h-4 w-4"  weight="duotone"/>} />
      </div>

      {/* Textarea + Actions */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <label htmlFor="word-counter-input" className="text-sm font-medium text-gray-700">
            Enter or paste your text
          </label>
          <div className="flex gap-2">
            <button
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium text-gray-700 bg-white border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
            >
              {copied ? <Check className="h-3.5 w-3.5 text-green-600"  weight="duotone"/> : <Copy className="h-3.5 w-3.5"  weight="duotone"/>}
              {copied ? 'Copied' : 'Copy'}
            </button>
            <button
              onClick={handleClear}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium text-gray-700 bg-white border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
            >
              <Trash className="h-3.5 w-3.5"  weight="duotone"/>
              Clear
            </button>
          </div>
        </div>
        <textarea
          id="word-counter-input"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Type or paste your text here..."
          className="w-full h-64 p-4 text-gray-900 bg-white border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500 resize-y text-sm leading-relaxed placeholder:text-gray-400"
        />
      </div>

      {/* Time Estimates + Top Words */}
      <div className="grid lg:grid-cols-2 gap-6">
        {/* Time Estimates */}
        <div className="bg-white border border-gray-200 rounded-xl p-5 space-y-4">
          <h3 className="text-sm font-semibold text-gray-900 flex items-center gap-2">
            <Clock className="h-4 w-4 text-primary-500"  weight="duotone"/>
            Time Estimates
          </h3>
          <div className="space-y-3">
            <div className="flex items-center justify-between py-2 border-b border-gray-100">
              <span className="text-sm text-gray-600">Reading Time</span>
              <span className="text-sm font-semibold text-gray-900">{stats.readingTime}</span>
            </div>
            <div className="flex items-center justify-between py-2">
              <span className="text-sm text-gray-600">Speaking Time</span>
              <span className="text-sm font-semibold text-gray-900">{stats.speakingTime}</span>
            </div>
          </div>
          <p className="text-xs text-gray-400">
            Based on average reading speed of 200 wpm and speaking speed of 130 wpm.
          </p>
        </div>

        {/* Top Words */}
        <div className="bg-white border border-gray-200 rounded-xl p-5 space-y-4">
          <h3 className="text-sm font-semibold text-gray-900 flex items-center gap-2">
            <ChartBar className="h-4 w-4 text-primary-500"  weight="duotone"/>
            Top Keywords
          </h3>
          {topWords.length === 0 ? (
            <p className="text-sm text-gray-400 py-4 text-center">
              Start typing to see keyword density
            </p>
          ) : (
            <div className="space-y-2">
              {topWords.map((item) => (
                <div key={item.word} className="flex items-center gap-3">
                  <span className="text-sm text-gray-700 w-24 truncate font-medium">{item.word}</span>
                  <div className="flex-1 bg-gray-100 rounded-full h-2 overflow-hidden">
                    <div
                      className="bg-primary-500 h-2 rounded-full transition-all"
                      style={{ width: `${Math.min(item.density * 3, 100)}%` }}
                    />
                  </div>
                  <span className="text-xs text-gray-500 w-20 text-right">
                    {item.count}× ({item.density.toFixed(1)}%)
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function StatCard({ label, value, icon }: { label: string; value: number; icon: React.ReactNode }) {
  return (
    <div className="bg-white border border-gray-200 rounded-xl p-4 text-center space-y-1">
      <div className="flex items-center justify-center text-gray-400">{icon}</div>
      <div className="text-2xl font-bold text-gray-900">{value.toLocaleString()}</div>
      <div className="text-xs text-gray-500 font-medium">{label}</div>
    </div>
  );
}
