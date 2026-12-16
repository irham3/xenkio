import { Button } from '@/components/ui/button';
import { Copy, Check, WarningCircle } from '@phosphor-icons/react/dist/ssr';
import { cn } from '@/lib/utils';
import { EmptyState } from '@/components/shared';
import { formatTimestampDisplay } from '../lib/timestamp-utils';
import type { ConversionResult, DateConversionResult } from '../types';
import { CopyButton } from './copy-button';

interface CopyState {
    copiedField: string | null;
    onCopy: (text: string, field: string) => void;
}

type TimestampResultProps = CopyState & {
    result: ConversionResult | null;
    timezone: string;
};

export function TimestampResult({ result, timezone, copiedField, onCopy }: TimestampResultProps) {
    return !result ? (
        <EmptyState className="h-full">Converted formats appear here</EmptyState>
    ) : !result.isValid ? (
        <div className="flex flex-col items-center justify-center h-full text-center">
            <h3 className="text-sm font-semibold text-error-600 mb-1">Invalid timestamp</h3>
            <p className="text-xs text-error-600">{result.error}</p>
        </div>
    ) : (
        <div className="space-y-4">
            <h3 className="text-sm font-semibold text-ink">Converted date & time</h3>

            {/* Main Display */}
            <div className="panel p-4">
                <div className="text-center mb-4">
                    <p className="text-2xl font-semibold text-ink mb-1">{result.formatted.date}</p>
                    <p className="text-lg text-gray-600 font-medium">{result.formatted.time}</p>
                    <p className="text-sm text-primary-600 font-medium mt-2">{result.relative}</p>
                </div>
            </div>

            {/* Format Grid */}
            <div className="grid gap-3">
                {/* Timestamps */}
                <div className="grid grid-cols-2 gap-3">
                    <div className="p-3 bg-surface rounded-lg border border-gray-200">
                        <div className="flex items-center justify-between mb-1">
                            <span className="text-xs text-gray-500 font-semibold">Seconds</span>
                            <CopyButton
                                text={result.timestamp.toString()}
                                field="seconds"
                                copiedField={copiedField}
                                onCopy={onCopy}
                            />
                        </div>
                        <p className="text-sm font-mono text-ink break-all">{result.timestamp}</p>
                    </div>
                    <div className="p-3 bg-surface rounded-lg border border-gray-200">
                        <div className="flex items-center justify-between mb-1">
                            <span className="text-xs text-gray-500 font-semibold">Milliseconds</span>
                            <CopyButton
                                text={result.timestampMs.toString()}
                                field="ms"
                                copiedField={copiedField}
                                onCopy={onCopy}
                            />
                        </div>
                        <p className="text-sm font-mono text-ink break-all">{result.timestampMs}</p>
                    </div>
                </div>

                {/* ISO 8601 */}
                <div className="p-3 bg-surface rounded-lg border border-gray-200">
                    <div className="flex items-center justify-between mb-1">
                        <span className="text-xs text-gray-500 font-semibold">ISO 8601</span>
                        <CopyButton text={result.iso} field="iso" copiedField={copiedField} onCopy={onCopy} />
                    </div>
                    <p className="text-sm font-mono text-ink break-all">{result.iso}</p>
                </div>

                {/* UTC String */}
                <div className="p-3 bg-surface rounded-lg border border-gray-200">
                    <div className="flex items-center justify-between mb-1">
                        <span className="text-xs text-gray-500 font-semibold">UTC string</span>
                        <CopyButton text={result.utc} field="utc" copiedField={copiedField} onCopy={onCopy} />
                    </div>
                    <p className="text-sm font-mono text-ink break-all">{result.utc}</p>
                </div>

                {/* Full Formatted */}
                <div className="p-3 bg-surface rounded-lg border border-gray-200">
                    <div className="flex items-center justify-between mb-1">
                        <span className="text-xs text-gray-500 font-semibold">{timezone}</span>
                        <CopyButton
                            text={result.formatted.full}
                            field="full"
                            copiedField={copiedField}
                            onCopy={onCopy}
                        />
                    </div>
                    <p className="text-sm font-mono text-ink break-all">{result.formatted.full}</p>
                </div>
            </div>

            {result.error && (
                <p className="text-xs text-amber-600 bg-amber-50 p-2 rounded-lg">
                    <WarningCircle className="inline w-4 h-4 mr-1 align-text-bottom" weight="bold" />
                    {result.error}
                </p>
            )}
        </div>
    );
}

type DateResultProps = CopyState & {
    dateResult: DateConversionResult | null;
};

export function DateResult({ dateResult, copiedField, onCopy }: DateResultProps) {
    return !dateResult ? (
        <EmptyState className="h-full">The Unix timestamp appears here</EmptyState>
    ) : !dateResult.isValid ? (
        <div className="flex flex-col items-center justify-center h-full text-center">
            <h3 className="text-sm font-semibold text-error-600 mb-1">Invalid date</h3>
            <p className="text-xs text-error-600">{dateResult.error}</p>
        </div>
    ) : (
        <div className="space-y-4">
            <h3 className="text-sm font-semibold text-ink">Unix timestamp</h3>

            {/* Main Timestamp Display */}
            <div className="panel p-6 text-center">
                <p className="text-3xl font-semibold text-ink font-mono tracking-tight mb-3">
                    {formatTimestampDisplay(dateResult.timestamp)}
                </p>
                <p className="text-sm text-gray-500 mb-4">Seconds since the Unix epoch</p>
                <Button
                    onClick={() => onCopy(dateResult.timestamp.toString(), 'result-seconds')}
                    className={cn('gap-2', copiedField === 'result-seconds' && 'bg-affirm hover:bg-affirm')}
                >
                    {copiedField === 'result-seconds' ? (
                        <Check className="w-4 h-4" weight="bold" />
                    ) : (
                        <Copy className="w-4 h-4" weight="bold" />
                    )}
                    {copiedField === 'result-seconds' ? 'Copied' : 'Copy timestamp'}
                </Button>
            </div>

            {/* Both Formats */}
            <div className="grid grid-cols-2 gap-3">
                <div className="p-4 bg-surface rounded-lg border border-gray-200">
                    <div className="flex items-center justify-between mb-2">
                        <span className="text-xs text-gray-500 font-semibold">Seconds</span>
                        <CopyButton
                            text={dateResult.timestamp.toString()}
                            field="date-seconds"
                            copiedField={copiedField}
                            onCopy={onCopy}
                        />
                    </div>
                    <p className="text-lg font-mono text-ink font-semibold">{dateResult.timestamp}</p>
                </div>
                <div className="p-4 bg-surface rounded-lg border border-gray-200">
                    <div className="flex items-center justify-between mb-2">
                        <span className="text-xs text-gray-500 font-semibold">Milliseconds</span>
                        <CopyButton
                            text={dateResult.timestampMs.toString()}
                            field="date-ms"
                            copiedField={copiedField}
                            onCopy={onCopy}
                        />
                    </div>
                    <p className="text-lg font-mono text-ink font-semibold">{dateResult.timestampMs}</p>
                </div>
            </div>
        </div>
    );
}
