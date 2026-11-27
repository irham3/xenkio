'use client';

import { useState, useCallback } from 'react';
import { Check, Copy, Eraser, ListNumbers, Trash } from '@phosphor-icons/react/dist/ssr';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';
import {
  MAX_START,
  getLineParts,
  transformText,
  type LineNumberAction,
  type LineNumberFormat,
  type TransformResult,
} from '../lib/line-numbers';

interface ActionOption {
  id: LineNumberAction;
  label: string;
  description: string;
  icon: React.ReactNode;
}

interface NumberFormatOption {
  id: LineNumberFormat;
  label: string;
  preview: string;
}

const ACTIONS: ActionOption[] = [
  {
    id: 'add',
    label: 'Add Numbers',
    description: 'Prefix every line with the selected list format.',
    icon: <ListNumbers className="w-4 h-4" weight="duotone" />,
  },
  {
    id: 'remove',
    label: 'Remove Numbers',
    description: 'Strip prefixes like 1., 1), [1], and lettered, Roman or gutter numbering that runs in sequence.',
    icon: <Eraser className="w-4 h-4" weight="duotone" />,
  },
];

const NUMBER_FORMATS: NumberFormatOption[] = [
  { id: 'decimal-dot', label: 'Decimal Dot', preview: '1. Line' },
  { id: 'decimal-paren', label: 'Decimal Paren', preview: '1) Line' },
  { id: 'decimal-colon', label: 'Decimal Colon', preview: '1: Line' },
  { id: 'bracketed', label: 'Bracketed', preview: '[1] Line' },
  { id: 'pipe', label: 'Pipe', preview: '1 | Line' },
  { id: 'padded-dot', label: 'Padded', preview: '01. Line' },
  { id: 'upper-alpha', label: 'Upper Alpha', preview: 'A. Line' },
  { id: 'lower-alpha', label: 'Lower Alpha', preview: 'a. Line' },
  { id: 'upper-roman', label: 'Roman', preview: 'I. Line' },
  { id: 'lower-roman', label: 'Lower Roman', preview: 'i. Line' },
];

export function LineNumbererTool() {
  const [input, setInput] = useState('');
  const [selectedFormat, setSelectedFormat] = useState<LineNumberFormat>('decimal-dot');
  const [result, setResult] = useState<TransformResult | null>(null);
  const [copied, setCopied] = useState(false);
  const [startAt, setStartAt] = useState('1');
  const [skipBlank, setSkipBlank] = useState(false);

  const output = result?.output ?? '';
  const lineCount = input ? getLineParts(input).lines.length : 0;
  const charCount = input.replace(/[\uD800-\uDBFF][\uDC00-\uDFFF]/g, ' ').length;

  const handleTransform = useCallback(
    (action: LineNumberAction) => {
      if (!input) {
        toast.error('Please enter some text first');
        return;
      }

      const nextResult = transformText(input, action, selectedFormat, {
        startAt: Number(startAt),
        skipBlank,
      });
      setResult(nextResult);
      setCopied(false);

      if (action === 'add') {
        toast.success(`Added numbers to ${nextResult.changedLines} ${nextResult.changedLines === 1 ? 'line' : 'lines'}`);
      } else if (nextResult.changedLines > 0) {
        toast.success(`Removed prefixes from ${nextResult.changedLines} ${nextResult.changedLines === 1 ? 'line' : 'lines'}`);
      } else {
        toast.info('No line number prefixes found');
      }
    },
    [input, selectedFormat, startAt, skipBlank]
  );

  const handleCopy = useCallback(async () => {
    if (!output) return;

    try {
      await navigator.clipboard.writeText(output);
      setCopied(true);
      toast.success('Copied to clipboard');
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error('Failed to copy');
    }
  }, [output]);

  const handleClear = useCallback(() => {
    setInput('');
    setResult(null);
    setCopied(false);
  }, []);

  return (
    <div className="w-full">
      <div className="bg-white rounded-2xl border border-gray-200 overflow-hidden shadow-soft">
        <div className="grid lg:grid-cols-2 gap-0">
          <div className="p-4 lg:p-5 border-b lg:border-b-0 lg:border-r border-gray-100 bg-white">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <Label className="text-sm font-semibold text-gray-800">Input</Label>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleClear}
                  disabled={!input}
                  className="h-7 text-xs gap-1.5 text-gray-500 hover:text-gray-700"
                >
                  <Trash className="w-3 h-3" weight="duotone" />
                  Clear
                </Button>
              </div>
              <textarea
                aria-label="Input text"
                value={input}
                onChange={(event) => setInput(event.target.value)}
                placeholder="Paste text or a numbered code snippet here..."
                className="w-full h-56 lg:h-72 p-3 rounded-lg border border-gray-200 bg-gray-50 focus:bg-white focus:border-primary-300 focus:ring-2 focus:ring-primary-100 text-sm text-gray-900 placeholder:text-gray-400 resize-none outline-none transition-all font-mono"
              />
              <div className="flex items-center gap-4 text-xs text-gray-500">
                <span>{charCount} characters</span>
                <span className="w-px h-3 bg-gray-200" />
                <span>{lineCount} {lineCount === 1 ? 'line' : 'lines'}</span>
              </div>
            </div>
          </div>

          <div className="p-4 lg:p-5 bg-gray-50/50">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <Label className="text-sm font-semibold text-gray-800">Output</Label>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleCopy}
                  disabled={!output}
                  className={cn(
                    'h-7 text-xs gap-1.5',
                    copied ? 'text-success-600' : 'text-gray-500 hover:text-gray-700'
                  )}
                >
                  {copied ? <Check className="w-3 h-3" weight="duotone" /> : <Copy className="w-3 h-3" weight="duotone" />}
                  {copied ? 'Copied' : 'Copy'}
                </Button>
              </div>
              <textarea
                aria-label="Output text"
                value={output}
                readOnly
                placeholder="Processed text will appear here..."
                className="w-full h-56 lg:h-72 p-3 rounded-lg border border-gray-200 bg-white text-sm text-gray-900 placeholder:text-gray-400 resize-none outline-none font-mono"
              />
              <div className="flex items-center gap-4 text-xs text-gray-500">
                <span>
                  Processed: <strong className="text-gray-800">{result?.lineCount ?? 0}</strong> {(result?.lineCount ?? 0) === 1 ? 'line' : 'lines'}
                </span>
                <span className="w-px h-3 bg-gray-200" />
                <span>
                  Changed: <strong className="text-primary-600">{result?.changedLines ?? 0}</strong> {(result?.changedLines ?? 0) === 1 ? 'line' : 'lines'}
                </span>
              </div>
            </div>
          </div>
        </div>

        <div className="p-4 lg:p-5 border-t border-gray-100 bg-gray-50/60 grid md:grid-cols-2 gap-4">
          <div>
            <Label className="text-sm font-semibold text-gray-800 mb-2 block">Add Number Format</Label>
            <div className="flex flex-wrap gap-2">
              {NUMBER_FORMATS.map((format) => {
                const prefix = format.preview.replace(' Line', '');

                return (
                  <button
                    key={format.id}
                    type="button"
                    aria-pressed={selectedFormat === format.id}
                    onClick={() => setSelectedFormat(format.id)}
                    className={cn(
                      'inline-flex items-center gap-2 px-2.5 py-1.5 rounded-md text-xs font-medium transition-all duration-200 border',
                      selectedFormat === format.id
                        ? 'bg-primary-500 text-white border-primary-500 shadow-sm'
                        : 'bg-white text-gray-600 border-gray-200 hover:border-gray-300 hover:bg-gray-50'
                    )}
                  >
                    <span>{format.label}</span>
                    <span
                      className={cn(
                        'font-mono',
                        selectedFormat === format.id ? 'text-white/80' : 'text-gray-400'
                      )}
                    >
                      {prefix}
                    </span>
                  </button>
                );
              })}
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-4 text-xs text-gray-700">
              <label className="inline-flex items-center gap-2">
                Start at
                <input
                  type="number"
                  min={0}
                  max={MAX_START}
                  value={startAt}
                  onChange={(event) => setStartAt(event.target.value)}
                  className="h-8 w-24 rounded-md border border-gray-200 bg-white px-2 text-xs outline-none focus:border-primary-300 focus:ring-2 focus:ring-primary-100"
                />
              </label>
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={skipBlank}
                  onChange={(event) => setSkipBlank(event.target.checked)}
                  className="rounded border-gray-300 text-primary-500 focus:ring-primary-300"
                />
                Skip blank lines
              </label>
            </div>
          </div>

          <div>
            <Label className="text-sm font-semibold text-gray-800 mb-2 block">Actions</Label>
            <div className="flex flex-wrap gap-2">
              {ACTIONS.map((action) => (
                <button
                  key={action.id}
                  type="button"
                  onClick={() => handleTransform(action.id)}
                  disabled={!input}
                  className={cn(
                    'inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition-all duration-200 border',
                    input && action.id === 'add'
                      ? 'bg-primary-500 text-white border-primary-500 hover:bg-primary-600 shadow-sm'
                      : input
                        ? 'bg-white text-gray-600 border-gray-200 hover:border-gray-300 hover:bg-gray-50'
                        : 'bg-gray-100 text-gray-400 border-gray-100 cursor-not-allowed'
                  )}
                >
                  {action.icon}
                  <span>{action.label}</span>
                </button>
              ))}
            </div>
            <p className="text-xs text-gray-500 mt-2">
              Add uses the selected format. Remove keeps letters and bare numbers unless they run in sequence.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
