'use client';

import { useState, useCallback } from 'react';
import { Copy, Check, Trash, ArrowsDownUp, ArrowDown, ArrowRight } from '@phosphor-icons/react/dist/ssr';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';

type SwapMode = 'space-to-newline' | 'newline-to-space';

interface ModeOption {
  id: SwapMode;
  label: string;
  description: string;
  icon: React.ReactNode;
}

const MODES: ModeOption[] = [
  {
    id: 'space-to-newline',
    label: 'Space → Newline',
    description: 'Replace spaces and tabs with line breaks, splitting inline text into separate lines.',
    icon: <ArrowDown className="w-4 h-4" weight="duotone" />,
  },
  {
    id: 'newline-to-space',
    label: 'Newline → Space',
    description: 'Replace line breaks with spaces, joining multiple lines into a single line.',
    icon: <ArrowRight className="w-4 h-4" weight="duotone" />,
  },
];

// Horizontal whitespace, leaving non-breaking spaces alone.
const SPACES = /[^\S\r\n\u2028\u2029\u00a0\u202f\ufeff]+/g;

function applySwap(text: string, mode: SwapMode): string {
  const lines = text.split(/\r\n|\r|\n|\u2028|\u2029/);

  switch (mode) {
    case 'space-to-newline':
      // Blank lines and the final newline survive; edge spaces add no empty lines.
      return lines.map((line) => line.split(SPACES).filter(Boolean).join('\n')).join('\n');
    case 'newline-to-space':
      // Only line edges are trimmed, so spacing inside a line is kept as typed.
      return lines.map((line) => line.trim()).filter(Boolean).join(' ');
  }
}

export function LinebreakSwapTool() {
  const [input, setInput] = useState('');
  const [mode, setMode] = useState<SwapMode>('space-to-newline');
  const [copied, setCopied] = useState(false);
  const [output, setOutput] = useState('');

  const handleSwap = useCallback(() => {
    if (!input.trim()) {
      toast.error('Please enter some text first');
      return;
    }
    setOutput(applySwap(input, mode));
  }, [input, mode]);

  const charCount = input.replace(/[\uD800-\uDBFF][\uDC00-\uDFFF]/g, ' ').length;
  const wordCount = input.trim() ? input.trim().split(/\s+/).length : 0;
  const lineCount = input ? input.replace(/\n$/, '').split('\n').length : 0;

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
    setOutput('');
  }, []);

  return (
    <div className="w-full">
      <div className="panel overflow-hidden">
        {/* Mode Selector */}
        <div className="border-b border-gray-200 p-4 sm:p-5">
          <Label className="text-sm font-semibold text-ink mb-3 block">Conversion mode</Label>
          <div className="flex flex-wrap gap-2">
            {MODES.map((m) => (
              <button
                key={m.id}
                type="button"
                aria-pressed={mode === m.id}
                onClick={() => setMode(m.id)}
                className="inline-flex min-h-11 items-center gap-2 rounded-full bg-washi-deep px-4 text-sm font-medium text-ink transition-colors aria-pressed:bg-ink aria-pressed:text-white"
              >
                {m.icon}
                <span>{m.label}</span>
              </button>
            ))}
          </div>
          <p className="text-xs text-gray-600 mt-2">
            {MODES.find((m) => m.id === mode)?.description}
          </p>
        </div>

        {/* Input / Output Panels */}
        <div className="grid lg:grid-cols-2">
          {/* Input Panel */}
          <div className="min-w-0 border-b border-gray-200 p-4 sm:p-5 lg:border-b-0 lg:border-r">
            <div className="space-y-3">
              <div className="flex min-h-11 flex-wrap items-center justify-between gap-3">
                <Label className="text-sm font-semibold text-ink">Input</Label>
                <Button
                  variant="outline"
                  onClick={handleClear}
                  disabled={!input}
                  className="gap-1.5"
                >
                  <Trash className="w-3 h-3" weight="duotone" />
                  Clear
                </Button>
              </div>
              <textarea
                aria-label="Input text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Type or paste your text here..."
                className="field h-64 resize-y text-sm leading-relaxed lg:h-72"
              />
              {/* Stats */}
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-gray-600">
                <span>{charCount} characters</span>
                <span aria-hidden="true" className="h-3 w-px bg-gray-200" />
                <span>{wordCount} words</span>
                <span aria-hidden="true" className="h-3 w-px bg-gray-200" />
                <span>{lineCount} {lineCount === 1 ? 'line' : 'lines'}</span>
              </div>
              <button
                onClick={handleSwap}
                disabled={!input.trim()}
                className="btn-primary mt-3 w-full text-sm"
              >
                <ArrowsDownUp className="w-4 h-4" weight="duotone" />
                Swap
              </button>
            </div>
          </div>

          {/* Output Panel */}
          <div className="min-w-0 p-4 sm:p-5">
            <div className="space-y-3">
              <div className="flex min-h-11 flex-wrap items-center justify-between gap-3">
                <Label className="text-sm font-semibold text-ink">Output</Label>
                <Button
                  variant="outline"
                  onClick={handleCopy}
                  disabled={!output}
                  className={cn('gap-1.5', copied && 'text-success-700')}
                >
                  {copied ? <Check className="w-3 h-3" weight="duotone" /> : <Copy className="w-3 h-3" weight="duotone" />}
                  {copied ? 'Copied' : 'Copy'}
                </Button>
              </div>
              <textarea
                aria-label="Converted output"
                value={output}
                readOnly
                placeholder="Converted text will appear here..."
                className="field h-64 resize-y text-sm leading-relaxed lg:h-72 bg-washi"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
