'use client';

import {
    Link,
    ArrowCounterClockwise,
    Scissors,
    Trash,
    Clock,
    WarningCircle,
    CheckCircle,
    CircleNotch,
} from '@phosphor-icons/react/dist/ssr';
import { Button } from '@/components/ui/button';
import { CopyButton } from '@/components/shared';
import { cn } from '@/lib/utils';
import { useLinkShortener } from '../hooks/use-link-shortener';
import { MAX_ALIAS_LENGTH } from '../lib/link-shortener-utils';
import { LinkRow } from './link-row';
import { ManageExisting } from './manage-existing';
import { TurnstileWidget } from './turnstile-widget';

export function LinkShortenerTool() {
    const {
        state,
        setUrl,
        setAlias,
        setToken,
        shorten,
        resetForm,
        editLink,
        deleteRemote,
        importLink,
        removeFromList,
        clearHistory,
    } = useLinkShortener();

    const isLoading = state.status === 'loading';

    return (
        <div className="space-y-8">
            {/* Main Input Card */}
            <div className="panel p-6 md:p-8 space-y-6">
                <h2 className="text-lg font-semibold text-ink flex items-center gap-2">
                    <Scissors className="h-5 w-5 text-brand" weight="duotone" />
                    Shorten a URL
                </h2>

                {/* URL Input */}
                <div className="space-y-2">
                    <label htmlFor="long-url" className="text-xs font-semibold text-gray-600">
                        Long URL <span className="text-error-600">*</span>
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
                        <span className="px-3 text-xs text-gray-600 font-mono shrink-0">/s/</span>
                        <input
                            id="alias"
                            type="text"
                            value={state.alias}
                            onChange={(e) => setAlias(e.target.value)}
                            disabled={isLoading}
                            className="flex-1 h-full bg-transparent text-sm font-mono focus:outline-none pr-3 disabled:opacity-50"
                            placeholder="promo-natal"
                            maxLength={MAX_ALIAS_LENGTH}
                        />
                    </div>
                    <p className="text-xs text-gray-600">
                        Letters, numbers, hyphens and more. Leave empty for a random one.
                    </p>
                </div>

                <p className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-800 leading-relaxed">
                    Xenkio stores your URL and alias on its servers so the link can redirect, and anyone who has the
                    short link can open it. Do not shorten private links. This tool needs an internet connection. Your
                    edit key stays only in this browser: copy it to change or delete the link later.
                </p>

                <TurnstileWidget onToken={setToken} resetKey={state.turnstileResetKey} />

                {/* Actions */}
                <div className="flex items-center gap-3">
                    <Button
                        onClick={shorten}
                        disabled={isLoading || !state.url.trim() || !state.turnstileToken}
                        className={cn(
                            'h-11 px-6 rounded-xl font-semibold text-sm cursor-pointer flex-1 sm:flex-none',
                            'bg-solid hover:bg-solid-hover text-white transition-colors',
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
                        <div className="flex items-center gap-2 bg-surface rounded-lg border border-success-100 px-3 py-2">
                            <Link className="h-4 w-4 text-success-600 shrink-0" />
                            <a
                                href={state.result.shortUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="flex-1 text-sm font-mono font-semibold text-success-700 hover:underline truncate"
                            >
                                {state.result.shortUrl}
                            </a>
                            <CopyButton value={state.result.shortUrl} label="Copy" className="rounded-lg shrink-0" />
                        </div>
                        <div className="flex flex-wrap items-center gap-2 text-xs text-success-700">
                            <CopyButton value={state.result.manageToken} label="Copy edit key" className="rounded-lg" />
                            <span>Save it now. It is the only way to edit or delete this link.</span>
                        </div>
                    </div>
                )}
            </div>

            {/* History */}
            {state.history.length > 0 && (
                <div className="panel p-6 md:p-8 space-y-4">
                    <div className="flex items-center justify-between">
                        <h2 className="text-lg font-semibold text-ink flex items-center gap-2">
                            <Clock className="h-5 w-5 text-brand" weight="duotone" />
                            Your links
                            <span className="text-sm font-normal text-gray-600">({state.history.length})</span>
                        </h2>
                        <Button
                            variant="outline"
                            onClick={() => {
                                if (
                                    window.confirm(
                                        'Remove every link from this list? You lose their edit keys. The links keep working.',
                                    )
                                ) {
                                    clearHistory();
                                }
                            }}
                            className="rounded-xl border-gray-200 hover:bg-error-50 hover:border-red-200 hover:text-error-600 text-gray-600 cursor-pointer transition-colors"
                        >
                            <Trash className="h-3.5 w-3.5 mr-1.5" weight="duotone" />
                            Clear all
                        </Button>
                    </div>

                    <div className="space-y-2">
                        {state.history.map((item) => (
                            <LinkRow
                                key={item.id}
                                link={item}
                                onEdit={editLink}
                                onDelete={deleteRemote}
                                onRemoveFromList={removeFromList}
                            />
                        ))}
                    </div>
                </div>
            )}

            <ManageExisting onImport={importLink} />

            <p className="text-xs text-gray-600 leading-relaxed">
                Your list and edit keys are saved only in this browser. Clearing site data removes them. Found a short
                link that is abusive?{' '}
                <a
                    href="https://github.com/irham3/xenkio/issues/new?title=Report+a+short+link"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="underline"
                >
                    Report it
                </a>
                .
            </p>
        </div>
    );
}
