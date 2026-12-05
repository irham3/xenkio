'use client';

import {
    Link,
    ArrowCounterClockwise,
    Scissors,
    Trash,
    ArrowSquareOut,
    Clock,
    WarningCircle,
    CheckCircle,
    CircleNotch,
} from '@phosphor-icons/react/dist/ssr';
import { Button } from '@/components/ui/button';
import { CopyButton } from '@/components/shared';
import { cn } from '@/lib/utils';
import { useLinkShortener } from '../hooks/use-link-shortener';

function formatDate(ts: number): string {
    return new Intl.DateTimeFormat('en-US', {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
    }).format(new Date(ts));
}

function truncate(str: string, max: number): string {
    return str.length > max ? `${str.slice(0, max)}…` : str;
}

export function LinkShortenerTool() {
    const { state, setUrl, setAlias, shorten, resetForm, deleteHistory, clearHistory } = useLinkShortener();

    const isLoading = state.status === 'loading';

    return (
        <div className="space-y-8">
            {/* Main Input Card */}
            <div className="panel p-6 md:p-8 space-y-6">
                <h2 className="text-lg font-semibold text-ink flex items-center gap-2">
                    <Scissors className="h-5 w-5 text-primary" weight="duotone" />
                    Shorten a URL
                </h2>

                {/* URL Input */}
                <div className="space-y-2">
                    <label htmlFor="long-url" className="text-xs font-semibold text-gray-600">
                        Long URL <span className="text-error-500">*</span>
                    </label>
                    <div className="flex gap-2">
                        <input
                            id="long-url"
                            type="url"
                            value={state.url}
                            onChange={(e) => setUrl(e.target.value)}
                            onKeyDown={(e) => {
                                if (e.key === 'Enter') shorten();
                            }}
                            disabled={isLoading}
                            className="field flex-1 text-sm font-mono disabled:opacity-50"
                            placeholder="https://example.com/path?query=value"
                        />
                    </div>
                </div>

                {/* Alias */}
                <div className="space-y-2 sm:max-w-sm">
                    <label htmlFor="alias" className="text-xs font-semibold text-gray-600">
                        Custom alias <span className="text-gray-600 font-normal">(optional)</span>
                    </label>
                    <div className="flex items-center h-10 bg-gray-50 border border-gray-200 rounded-xl overflow-hidden focus-within:ring-2 focus-within:ring-primary/20 focus-within:border-primary-400 transition-colors">
                        <span className="px-3 text-xs text-gray-600 font-mono shrink-0">v.gd/</span>
                        <input
                            id="alias"
                            type="text"
                            value={state.alias}
                            onChange={(e) => setAlias(e.target.value)}
                            disabled={isLoading}
                            className="flex-1 h-full bg-transparent text-sm font-mono focus:outline-none pr-3 disabled:opacity-50"
                            placeholder="my_alias"
                            maxLength={30}
                        />
                    </div>
                    <p className="text-xs text-gray-600">5 to 30 characters: letters, numbers, underscore</p>
                </div>

                <p className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-800 leading-relaxed">
                    <strong>v.gd</strong>, an outside service, receives your URL, alias and IP address. Links cannot be
                    edited or deleted and anyone who guesses one can open it, so do not shorten private links. See its{' '}
                    <a href="https://v.gd/terms.php" target="_blank" rel="noopener noreferrer" className="underline">
                        terms
                    </a>{' '}
                    and{' '}
                    <a href="https://v.gd/privacy.php" target="_blank" rel="noopener noreferrer" className="underline">
                        privacy policy
                    </a>
                    .
                </p>

                {/* Actions */}
                <div className="flex items-center gap-3">
                    <Button
                        onClick={shorten}
                        disabled={isLoading || !state.url.trim()}
                        className={cn(
                            'h-11 px-6 rounded-xl font-semibold text-sm cursor-pointer flex-1 sm:flex-none',
                            'bg-ink hover:bg-primary-900 text-white transition-colors',
                        )}
                    >
                        {isLoading ? (
                            <CircleNotch className="h-4 w-4 mr-2 animate-spin" weight="duotone" />
                        ) : (
                            <Scissors className="h-4 w-4 mr-2" weight="duotone" />
                        )}
                        {isLoading ? 'Shortening…' : 'Shorten URL'}
                    </Button>
                    <Button
                        onClick={resetForm}
                        variant="outline"
                        disabled={isLoading}
                        className="h-11 rounded-xl border-gray-200 hover:bg-gray-50 cursor-pointer"
                        aria-label="Reset form"
                    >
                        <ArrowCounterClockwise className="h-4 w-4" weight="duotone" />
                    </Button>
                </div>

                {/* Error */}
                {state.status === 'error' && state.error && (
                    <div
                        role="alert"
                        className="flex items-start gap-2.5 p-3.5 rounded-xl bg-error-50 border border-red-200 text-error-600 text-sm"
                    >
                        <WarningCircle className="h-4 w-4 mt-0.5 shrink-0" weight="duotone" />
                        <p>{state.error}</p>
                    </div>
                )}

                {/* Success Result */}
                {state.status === 'success' && state.result && (
                    <div className="p-4 rounded-xl bg-success-50 border border-success-100 space-y-3">
                        <div className="flex items-center gap-2 text-success-700">
                            <CheckCircle className="h-4 w-4 shrink-0" weight="duotone" />
                            <span className="text-sm font-semibold">Link ready</span>
                        </div>
                        <div className="flex items-center gap-2 bg-white rounded-lg border border-success-100 px-3 py-2">
                            <Link className="h-4 w-4 text-success-600 shrink-0" />
                            <a
                                href={state.result}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="flex-1 text-sm font-mono font-semibold text-success-700 hover:underline truncate"
                            >
                                {state.result}
                            </a>
                            <CopyButton value={state.result} label="Copy" className="rounded-lg shrink-0" />
                        </div>
                    </div>
                )}
            </div>

            {/* History */}
            {state.history.length > 0 && (
                <div className="panel p-6 md:p-8 space-y-4">
                    <div className="flex items-center justify-between">
                        <h2 className="text-lg font-semibold text-ink flex items-center gap-2">
                            <Clock className="h-5 w-5 text-primary" weight="duotone" />
                            History
                            <span className="text-sm font-normal text-gray-600">({state.history.length})</span>
                        </h2>
                        <Button
                            variant="outline"
                            onClick={clearHistory}
                            className="rounded-xl border-gray-200 hover:bg-error-50 hover:border-red-200 hover:text-error-600 text-gray-600 cursor-pointer transition-colors"
                        >
                            <Trash className="h-3.5 w-3.5 mr-1.5" weight="duotone" />
                            Clear all
                        </Button>
                    </div>

                    <div className="space-y-2">
                        {state.history.map((item) => (
                            <div
                                key={item.id}
                                className="flex items-center gap-3 p-3 rounded-xl border border-gray-100 bg-gray-50/50 hover:bg-gray-50 transition-colors group"
                            >
                                <div className="flex-1 min-w-0 space-y-0.5">
                                    <div className="flex items-center gap-1.5">
                                        <a
                                            href={item.shortUrl}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="text-sm font-semibold font-mono text-primary hover:underline"
                                        >
                                            {item.shortUrl}
                                        </a>
                                        <ArrowSquareOut
                                            className="h-3 w-3 text-gray-300 group-hover:text-gray-600 transition-colors"
                                            weight="duotone"
                                        />
                                    </div>
                                    <p className="text-xs text-gray-600 truncate">{truncate(item.originalUrl, 70)}</p>
                                    <p className="text-xs text-gray-300">{formatDate(item.createdAt)}</p>
                                </div>
                                <div className="flex items-center gap-1.5 shrink-0">
                                    <CopyButton
                                        value={item.shortUrl}
                                        label="Copy"
                                        showText={false}
                                        size="icon"
                                        className="rounded-lg opacity-60 group-hover:opacity-100 transition-opacity cursor-pointer"
                                    />
                                    <button
                                        type="button"
                                        onClick={() => deleteHistory(item.id)}
                                        className="p-1.5 rounded-lg text-gray-300 hover:text-error-600 hover:bg-error-50 transition-colors cursor-pointer"
                                        aria-label="Delete from history"
                                    >
                                        <Trash className="h-3.5 w-3.5" weight="duotone" />
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            <p className="text-xs text-gray-600 leading-relaxed">
                History is saved only in this browser. Removing an entry does not delete the v.gd link.
            </p>
        </div>
    );
}
