'use client';

import type { ReactNode } from 'react';
import { useCallback, useDeferredValue, useMemo, useState } from 'react';
import {
  Check,
  Copy,
  DownloadSimple,
  GridFour,
  SlidersHorizontal,
  Trash,
} from '@phosphor-icons/react/dist/ssr';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import {
  detectDelimiter,
  generateTable,
  parseTable,
  type Alignment,
  type DelimiterOption,
  type TableStyle,
} from '../lib/ascii-table';

const SAMPLE_INPUT = `Name,Role,Status,Notes
Ada Lovelace,Engineer,Active,First programmer
Grace Hopper,Computer scientist,Done,Popularized compiler work
Katherine Johnson,Mathematician,Review,Orbital calculations`;

const DELIMITER_OPTIONS: { value: DelimiterOption; label: string; hint: string }[] = [
  { value: 'auto', label: 'Auto', hint: 'Detect delimiter' },
  { value: ',', label: 'Comma', hint: 'CSV' },
  { value: '\t', label: 'Tab', hint: 'TSV' },
  { value: ';', label: 'Semicolon', hint: 'European CSV' },
  { value: '|', label: 'Pipe', hint: 'Pipe-separated' },
];

const STYLE_OPTIONS: { value: TableStyle; label: string; hint: string }[] = [
  { value: 'ascii', label: 'ASCII', hint: 'Plus, dash and pipe borders' },
  { value: 'unicode', label: 'Box', hint: 'Unicode box-drawing borders' },
  { value: 'markdown', label: 'Markdown', hint: 'GitHub-flavored Markdown table' },
];

const ALIGNMENT_OPTIONS: { value: Alignment; label: string; hint: string }[] = [
  { value: 'auto', label: 'Auto', hint: 'Right-align numeric columns' },
  { value: 'left', label: 'Left', hint: 'Left align every column' },
  { value: 'center', label: 'Center', hint: 'Center align every column' },
  { value: 'right', label: 'Right', hint: 'Right align every column' },
];

export function AsciiTableGeneratorTool() {
  const [input, setInput] = useState<string>(SAMPLE_INPUT);
  const [delimiter, setDelimiter] = useState<DelimiterOption>('auto');
  const [hasHeader, setHasHeader] = useState<boolean>(true);
  const [trimCells, setTrimCells] = useState<boolean>(true);
  const [rowSeparators, setRowSeparators] = useState<boolean>(false);
  const [align, setAlign] = useState<Alignment>('auto');
  const [style, setStyle] = useState<TableStyle>('ascii');
  const [maxColumnWidth, setMaxColumnWidth] = useState<number>(28);
  const [copied, setCopied] = useState<boolean>(false);

  const deferredInput = useDeferredValue(input);

  const detectedDelimiter = useMemo(() => detectDelimiter(deferredInput), [deferredInput]);

  const rows = useMemo(
    () => parseTable(deferredInput, delimiter, trimCells),
    [delimiter, deferredInput, trimCells],
  );

  const tableOutput = useMemo(
    () => generateTable(rows, { style, hasHeader, rowSeparators, align, maxColumnWidth }),
    [align, hasHeader, maxColumnWidth, rowSeparators, rows, style],
  );

  const dataRows = Math.max(0, rows.length - (hasHeader && rows.length > 0 ? 1 : 0));
  const columnCount = rows[0]?.length ?? 0;
  const cellCharacters = useMemo(
    () => rows.reduce((total, row) => row.reduce((sum, cell) => sum + Array.from(cell).length, total), 0),
    [rows],
  );
  const detectedLabel = DELIMITER_OPTIONS.find((option) => option.value === detectedDelimiter)?.label;

  const handleCopy = useCallback(async (): Promise<void> => {
    if (!tableOutput) {
      toast.error('Nothing to copy');
      return;
    }

    try {
      await navigator.clipboard.writeText(tableOutput);
      setCopied(true);
      toast.success('ASCII table copied');
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error('Failed to copy table');
    }
  }, [tableOutput]);

  const handleDownload = useCallback((): void => {
    if (!tableOutput) {
      toast.error('Nothing to download');
      return;
    }

    const blob = new Blob([tableOutput], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = 'ascii-table.txt';
    anchor.click();
    URL.revokeObjectURL(url);
    toast.success('ASCII table downloaded');
  }, [tableOutput]);

  const handleClear = useCallback((): void => {
    setInput('');
    toast.success('Input cleared');
  }, []);

  return (
    <div className="w-full space-y-6">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <StatCard label="Data Rows" value={dataRows} />
        <StatCard label="Columns" value={columnCount} />
        <StatCard label="Input Chars" value={cellCharacters} />
        <StatCard label="Output Lines" value={tableOutput ? tableOutput.split('\n').length : 0} />
      </div>

      <div className="bg-white rounded-2xl border border-gray-200 overflow-hidden shadow-soft">
        <div className="p-4 border-b border-gray-100 bg-gray-50/50 space-y-4">
          <div className="flex items-center gap-2">
            <SlidersHorizontal className="w-4 h-4 text-gray-500" weight="duotone" />
            <span className="text-sm font-semibold text-gray-800">Table Options</span>
            <span className="text-xs text-gray-400">
              Detected: {detectedLabel}
            </span>
          </div>

          <div className="grid md:grid-cols-2 gap-4">
            <ControlGroup label="Table style">
              {STYLE_OPTIONS.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => setStyle(option.value)}
                  title={option.hint}
                  aria-pressed={style === option.value}
                  className={cn(
                    'px-3 py-1.5 text-xs font-medium rounded-lg border transition-all duration-200',
                    style === option.value
                      ? 'bg-primary-500 text-white border-primary-500 shadow-sm'
                      : 'bg-white text-gray-600 border-gray-200 hover:border-gray-300 hover:text-gray-800',
                  )}
                >
                  {option.label}
                </button>
              ))}
            </ControlGroup>

            <ControlGroup label="Source delimiter">
              {DELIMITER_OPTIONS.map((option) => (
                <button
                  key={option.label}
                  type="button"
                  onClick={() => setDelimiter(option.value)}
                  title={option.hint}
                  aria-pressed={delimiter === option.value}
                  className={cn(
                    'px-3 py-1.5 text-xs font-medium rounded-lg border transition-all duration-200',
                    delimiter === option.value
                      ? 'bg-primary-500 text-white border-primary-500 shadow-sm'
                      : 'bg-white text-gray-600 border-gray-200 hover:border-gray-300 hover:text-gray-800',
                  )}
                >
                  {option.label}
                </button>
              ))}
            </ControlGroup>

            <ControlGroup label="Alignment">
              {ALIGNMENT_OPTIONS.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => setAlign(option.value)}
                  title={option.hint}
                  aria-pressed={align === option.value}
                  className={cn(
                    'px-3 py-1.5 text-xs font-medium rounded-lg border transition-all duration-200',
                    align === option.value
                      ? 'bg-primary-500 text-white border-primary-500 shadow-sm'
                      : 'bg-white text-gray-600 border-gray-200 hover:border-gray-300 hover:text-gray-800',
                  )}
                >
                  {option.label}
                </button>
              ))}
            </ControlGroup>

            <div className="space-y-2">
              <label htmlFor="max-column-width" className="text-xs font-semibold text-gray-500">
                Max column width
              </label>
              <div className="flex items-center gap-2">
                <input
                  id="max-column-width"
                  type="range"
                  min={8}
                  max={100}
                  value={maxColumnWidth}
                  disabled={style === 'markdown'}
                  onChange={(event) => setMaxColumnWidth(Number(event.target.value))}
                  className="w-32 accent-primary-500 disabled:opacity-40"
                />
                <span className="text-xs text-gray-600 tabular-nums">
                  {style === 'markdown' ? 'Markdown cells do not wrap' : maxColumnWidth}
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap gap-4">
            <CheckboxControl
              checked={hasHeader}
              label="First row is header"
              onChange={setHasHeader}
            />
            <CheckboxControl
              checked={trimCells}
              label="Trim cell whitespace"
              onChange={setTrimCells}
            />
            <CheckboxControl
              checked={rowSeparators}
              label="Separate every row"
              disabled={style === 'markdown'}
              onChange={setRowSeparators}
            />
          </div>
        </div>

        <div className="grid lg:grid-cols-2 gap-0">
          <div className="p-5 border-b lg:border-b-0 lg:border-r border-gray-100">
            <div className="flex items-center justify-between gap-3 mb-3">
              <label htmlFor="ascii-table-input" className="text-sm font-semibold text-gray-800">
                Input Data
              </label>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setInput(SAMPLE_INPUT)}
                  className="px-2.5 py-1 text-xs font-medium text-gray-600 bg-white border border-gray-200 rounded-md hover:bg-gray-50 transition-colors"
                >
                  Sample
                </button>
                <button
                  type="button"
                  onClick={handleClear}
                  disabled={!input}
                  className={cn(
                    'flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-md transition-all',
                    input
                      ? 'text-gray-500 hover:text-gray-700 hover:bg-gray-100'
                      : 'text-gray-300 cursor-not-allowed',
                  )}
                >
                  <Trash className="w-3.5 h-3.5" weight="duotone" />
                  Clear
                </button>
              </div>
            </div>
            <textarea
              id="ascii-table-input"
              value={input}
              onChange={(event) => setInput(event.target.value)}
              placeholder="Paste CSV, TSV, semicolon-separated, or pipe-separated data..."
              className="w-full h-80 p-3 text-sm text-gray-900 bg-gray-50 border border-gray-200 rounded-xl resize-y focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-400 transition-all placeholder:text-gray-400 font-mono"
              spellCheck={false}
            />
            <p className="mt-2 text-xs text-gray-400">
              Quoted CSV values and multi-line cells are supported.
            </p>
          </div>

          <div className="p-5 bg-gray-50/30">
            <div className="flex items-center justify-between gap-3 mb-3">
              <div className="flex items-center gap-2">
                <GridFour className="w-4 h-4 text-primary-500" weight="duotone" />
                <label htmlFor="ascii-table-output" className="text-sm font-semibold text-gray-800">
                  Table Output
                </label>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleDownload}
                  disabled={!tableOutput}
                  className={cn(
                    'flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-md transition-all',
                    tableOutput
                      ? 'text-gray-500 hover:text-gray-700 hover:bg-gray-100'
                      : 'text-gray-300 cursor-not-allowed',
                  )}
                >
                  <DownloadSimple className="w-3.5 h-3.5" weight="duotone" />
                  TXT
                </button>
                <button
                  type="button"
                  onClick={handleCopy}
                  disabled={!tableOutput}
                  className={cn(
                    'flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-md transition-all',
                    copied
                      ? 'text-success-600 bg-success-50'
                      : tableOutput
                        ? 'text-gray-500 hover:text-gray-700 hover:bg-gray-100'
                        : 'text-gray-300 cursor-not-allowed',
                  )}
                >
                  {copied ? (
                    <Check className="w-3.5 h-3.5" weight="duotone" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" weight="duotone" />
                  )}
                  {copied ? 'Copied' : 'Copy'}
                </button>
              </div>
            </div>
            <textarea
              id="ascii-table-output"
              value={tableOutput}
              readOnly
              wrap="off"
              placeholder="Your ASCII table will appear here..."
              className="w-full h-80 p-3 text-sm text-gray-900 bg-white border border-gray-200 rounded-xl resize-y focus:outline-none placeholder:text-gray-400 font-mono leading-relaxed"
              spellCheck={false}
            />
            <p className="mt-2 text-xs text-gray-400">
              Wide characters and emoji count as two columns, as terminals draw them. Some fonts differ.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

function StatCard({ label, value }: { label: string; value: number }) {
  return (
    <div className="bg-white border border-gray-200 rounded-xl p-4 text-center space-y-1">
      <div className="text-2xl font-bold text-gray-900 tabular-nums">{value.toLocaleString('en-US')}</div>
      <div className="text-xs text-gray-500 font-medium">{label}</div>
    </div>
  );
}

function ControlGroup({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="space-y-2" role="group" aria-label={label}>
      <p className="text-xs font-semibold text-gray-500">{label}</p>
      <div className="flex flex-wrap gap-1.5">{children}</div>
    </div>
  );
}

function CheckboxControl({
  checked,
  label,
  disabled = false,
  onChange,
}: {
  checked: boolean;
  label: string;
  disabled?: boolean;
  onChange: (value: boolean) => void;
}) {
  return (
    <label className="inline-flex items-center gap-2 text-xs font-medium text-gray-600 cursor-pointer">
      <input
        type="checkbox"
        checked={checked}
        disabled={disabled}
        onChange={(event) => onChange(event.target.checked)}
        className="h-4 w-4 rounded border-gray-300 text-primary-500 accent-primary-500"
      />
      {label}
    </label>
  );
}
