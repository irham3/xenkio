'use client';

import { useEffect, type ReactNode } from 'react';
import { BookmarkSimple, CornersOut } from '@phosphor-icons/react/dist/ssr';
import { ToolIcon } from '@/components/icons/ki';
import { HttpsNotice } from '@/components/tools/https-notice';
import { LocalReadout } from '@/components/tools/local-readout';
import { ModelsProvider } from '@/components/tools/models-context';
import { StartOverButton } from '@/components/tools/start-over-button';
import { ToolSessionContext } from '@/components/tools/tool-surface';
import { useToolSession } from '@/components/tools/use-tool-session';
import { useSavedTools } from '@/hooks/use-saved-tools';
import { HTTPS_NOTES } from '@/lib/https-notes';
import { readoutNote, usesNetwork } from '@/lib/network-tools';
import { cn } from '@/lib/utils';

interface ToolFrameProps {
    /** The registry slug: picks the icon and what Save and Recent remember. */
    slug: string;
    categoryId: string;
    title: string;
    description: string;
    path: string;
    children: ReactNode;
}

const ACTION =
    'inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-full px-3 font-medium text-ink hover:bg-surface';

/** The frame of a tool page: a short header on the sky with the page's h1 and its actions, then the page. */
export function ToolFrame({ slug, categoryId, title, description, path, children }: ToolFrameProps) {
    const session = useToolSession(path);
    const { favorites, toggleFavorite, recordVisit } = useSavedTools();
    const saved = favorites.includes(slug);
    const httpsNote = HTTPS_NOTES[slug];

    useEffect(() => recordVisit(slug), [slug, recordVisit]);

    return (
        <ToolSessionContext value={session}>
            <ModelsProvider>
                <header className="tool-header relative -mt-24 -mb-28 bg-linear-to-b from-sky-paper-top to-sky-paper-bottom pt-28 pb-36 print:hidden">
                    <div className="mx-auto flex max-w-[74rem] flex-wrap items-center gap-x-6 gap-y-3 px-4 sm:px-8">
                        <div className="flex min-w-0 flex-1 basis-80 items-center gap-4">
                            <span data-vt-header="" className="shrink-0" style={{ viewTransitionName: 'tool-icon' }}>
                                <ToolIcon slug={slug} categoryId={categoryId} size={56} />
                            </span>
                            <div className="min-w-0">
                                <h1 className="text-[1.75rem] leading-tight font-bold tracking-tight text-balance text-ink sm:text-4xl">
                                    {title}
                                </h1>
                                <p className="mt-1 max-w-2xl text-pretty text-primary-950 sm:text-lg">{description}</p>
                            </div>
                        </div>
                        <div className="flex items-center justify-between gap-x-4 max-sm:w-full max-sm:flex-row-reverse sm:flex-col sm:items-end">
                            <div className="flex items-center gap-1 sm:-mr-3">
                                {session.hasWork && <StartOverButton onClick={session.startOver} />}
                                <button
                                    type="button"
                                    aria-pressed={saved}
                                    aria-label={saved ? 'Saved to My desk' : 'Save to My desk'}
                                    onClick={() => toggleFavorite(slug)}
                                    className={ACTION}
                                >
                                    <BookmarkSimple
                                        aria-hidden="true"
                                        weight={saved ? 'fill' : 'bold'}
                                        className={cn('size-[1.125rem]', saved && 'text-brand')}
                                    />
                                    <span className="max-sm:hidden">{saved ? 'Saved' : 'Save'}</span>
                                </button>
                                <button
                                    type="button"
                                    aria-label="Full screen"
                                    onClick={session.fullscreen.toggle}
                                    className={ACTION}
                                >
                                    <CornersOut aria-hidden="true" weight="bold" className="size-[1.125rem]" />
                                    <span className="max-sm:hidden">Full screen</span>
                                </button>
                            </div>
                            <LocalReadout network={usesNetwork(slug)} label={readoutNote(slug)} />
                        </div>
                        {httpsNote && (
                            <HttpsNotice className="w-full">This page is on plain HTTP. {httpsNote}</HttpsNotice>
                        )}
                    </div>
                    <span aria-hidden="true" className="torn-edge absolute inset-x-0 -bottom-px h-5 bg-washi" />
                </header>
                {children}
            </ModelsProvider>
        </ToolSessionContext>
    );
}
