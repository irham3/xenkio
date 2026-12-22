'use client';

import { ErrorSlip } from '@/components/tools/spread';
import { CopyButton } from '@/components/shared';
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

    const result = state.status === 'success' ? state.result : null;

    return (
        <div className="space-y-9">
            <div className="grid gap-8 min-[54rem]:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
                <div className="space-y-5">
                    <div className="space-y-1">
                        <label htmlFor="long-url" className="block text-xl font-semibold text-ink">
                            Long URL
                        </label>
                        <input
                            id="long-url"
                            type="url"
                            required
                            value={state.url}
                            onChange={(e) => setUrl(e.target.value)}
                            onKeyDown={(e) => {
                                if (e.key === 'Enter') shorten();
                            }}
                            disabled={isLoading}
                            className="field w-full font-mono text-lg disabled:opacity-50"
                            placeholder="https://example.com/path?query=value"
                        />
                    </div>

                    <div className="max-w-sm space-y-1">
                        <label htmlFor="alias" className="block font-medium text-ink">
                            Custom alias (optional)
                        </label>
                        <div className="flex items-center gap-2 border-b-2 border-gray-400 focus-within:border-primary">
                            <span className="shrink-0 font-mono text-gray-600">/s/</span>
                            <input
                                id="alias"
                                type="text"
                                value={state.alias}
                                onChange={(e) => setAlias(e.target.value)}
                                disabled={isLoading}
                                className="min-h-11 min-w-0 flex-1 bg-transparent font-mono text-ink placeholder:text-gray-600 disabled:opacity-50"
                                placeholder="my-link"
                                maxLength={MAX_ALIAS_LENGTH}
                            />
                        </div>
                        <p className="text-[0.9375rem] text-gray-600">
                            Letters, numbers, hyphens and more. Leave empty for a random one.
                        </p>
                    </div>

                    <p className="max-w-2xl text-[0.9375rem] text-pretty text-gray-600">
                        <strong className="text-ink">
                            Xenkio stores your URL and alias on its servers so the link can redirect
                        </strong>
                        , and anyone who has the short link can open it. Do not shorten private links. This tool needs
                        an internet connection. Your edit key stays only in this browser: copy it to change or delete
                        the link later.
                    </p>

                    <TurnstileWidget onToken={setToken} resetKey={state.turnstileResetKey} />

                    <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
                        <button
                            type="button"
                            onClick={shorten}
                            disabled={isLoading || !state.url.trim() || !state.turnstileToken}
                            className="btn-primary px-8"
                        >
                            {isLoading ? 'Shortening…' : 'Shorten URL'}
                        </button>
                        <button type="button" onClick={resetForm} disabled={isLoading} className="link-action">
                            Reset form
                        </button>
                    </div>

                    {state.status === 'error' && state.error && <ErrorSlip>{state.error}</ErrorSlip>}
                </div>

                {/* The short link comes out as a luggage tag. */}
                <div className="self-center">
                    <div className="theme-fixed relative rotate-3 rounded-r-2xl bg-[#e9cf93] py-8 pr-6 pl-16 text-[#2b1d05] shadow-lg [clip-path:polygon(2.5rem_0,100%_0,100%_100%,2.5rem_100%,0_50%)]">
                        <span
                            aria-hidden="true"
                            className="absolute top-1/2 left-7 size-5 -translate-y-1/2 rounded-full border-4 border-[#a9864a] bg-white"
                        />
                        {result ? (
                            <>
                                <p className="font-semibold">Link ready</p>
                                <a
                                    href={result.shortUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="block font-mono text-xl font-bold break-all underline underline-offset-4"
                                >
                                    {result.shortUrl}
                                </a>
                            </>
                        ) : (
                            <>
                                <p className="font-semibold">Your short link</p>
                                <p className="font-mono text-xl font-bold break-all">/s/{state.alias || '······'}</p>
                            </>
                        )}
                    </div>
                    {result && (
                        <div className="mt-6 space-y-3">
                            <div className="flex flex-wrap gap-3">
                                <CopyButton value={result.shortUrl} label="Copy" className="min-h-11" />
                                <CopyButton value={result.manageToken} label="Copy edit key" className="min-h-11" />
                            </div>
                            <p className="text-gray-600">
                                Save the edit key now. It is the only way to edit or delete this link.
                            </p>
                        </div>
                    )}
                </div>
            </div>

            {state.history.length > 0 && (
                <section className="space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                        <h2 className="text-xl font-semibold text-ink">Your links ({state.history.length})</h2>
                        <button
                            type="button"
                            onClick={() => {
                                if (
                                    window.confirm(
                                        'Remove every link from this list? You lose their edit keys. The links keep working.',
                                    )
                                ) {
                                    clearHistory();
                                }
                            }}
                            className="link-action"
                        >
                            Clear all
                        </button>
                    </div>
                    <ul className="divide-y divide-dashed divide-gray-300 border-y border-dashed border-gray-300">
                        {state.history.map((item) => (
                            <LinkRow
                                key={item.id}
                                link={item}
                                onEdit={editLink}
                                onDelete={deleteRemote}
                                onRemoveFromList={removeFromList}
                            />
                        ))}
                    </ul>
                </section>
            )}

            <ManageExisting onImport={importLink} />

            <p className="text-[0.9375rem] text-pretty text-gray-600">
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
