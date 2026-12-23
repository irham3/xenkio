'use client';

import { useState } from 'react';
import { DownloadSimple } from '@phosphor-icons/react/dist/ssr';
import { DownloadRows } from '@/components/tools/download-rows';
import { BusyBar } from '@/features/audio-editor/components/busy-bar';
import { ChoiceCard } from '@/features/audio-editor/components/choice-card';
import type { BusyState } from '@/features/audio-editor/hooks/use-engine-job';
import { formatBytes } from '@/features/audio-editor/lib/formats';
import { downloadAll } from '@/lib/batch-download';
import { useDownloaded } from '@/lib/downloads/use-downloads';
import type { SavedResult, SaveKind } from '../hooks/use-captions';

interface SavePanelProps {
    /** The captions' language uses a script the burn-in font draws. */
    canBurn: boolean;
    hasCaptions: boolean;
    busy: BusyState | null;
    onCancel: () => void;
    onSave: (kind: SaveKind) => Promise<SavedResult | null>;
    /** Changes whenever the captions or their look change, so an old "Saved" line goes away. */
    version: unknown;
}

const KINDS: Array<{ id: SaveKind; title: string; detail: string; video: boolean }> = [
    { id: 'burn', title: 'Burned in', detail: 'MP4, shows everywhere, slower', video: true },
    { id: 'track', title: 'Subtitle track', detail: 'Fast, viewers turn it on', video: true },
    { id: 'srt', title: 'SRT file', detail: 'For YouTube and editors', video: false },
    { id: 'vtt', title: 'VTT file', detail: 'For web video players', video: false },
];

const download = (result: SavedResult) => void downloadAll([{ name: result.name, blob: result.blob }], result.name);

/** Where the captions go, and the one main action of the page. */
export function SavePanel({ canBurn, hasCaptions, busy, onCancel, onSave, version }: SavePanelProps) {
    const [chosen, setChosen] = useState<SaveKind>('burn');
    const [saved, setSaved] = useState<(SavedResult & { version: unknown }) | null>(null);
    const engine = useDownloaded('ffmpeg');
    const kind = chosen === 'burn' && !canBurn ? 'track' : chosen;
    const video = KINDS.find((option) => option.id === kind)?.video ?? false;
    const fresh = saved && saved.version === version ? saved : null;

    const run = async () => {
        const result = await onSave(kind);
        if (!result) return;
        setSaved({ ...result, version });
        download(result);
    };

    return (
        // No box of its own, so the pinned button can stay in view over the whole panel
        <section aria-labelledby="captions-save-heading" className="contents space-y-5">
            <h2
                id="captions-save-heading"
                className="border-t border-dashed border-gray-300 pt-5 text-xl font-semibold text-ink"
            >
                Save
            </h2>

            <fieldset className="space-y-2">
                <legend className="mb-1 text-ink">Captions as</legend>
                <div>
                    {KINDS.map((option) => (
                        <ChoiceCard
                            key={option.id}
                            name="captions-save"
                            checked={kind === option.id}
                            onSelect={() => setChosen(option.id)}
                            title={option.title}
                            detail={option.detail}
                            numeric={false}
                            disabled={option.id === 'burn' && !canBurn}
                        />
                    ))}
                </div>
                {!canBurn && (
                    <p className="text-[0.9375rem] text-gray-600">
                        Burned-in text works for languages written in the Latin alphabet for now. A subtitle track shows
                        this language with the viewer&apos;s own fonts.
                    </p>
                )}
                {kind === 'burn' && (
                    <p className="text-[0.9375rem] text-gray-600">
                        The picture is re-encoded with the captions in it. A minute of HD video can take a few minutes
                        on a phone.
                    </p>
                )}
            </fieldset>

            {video && <DownloadRows ids={['ffmpeg']} />}
            <div className="tool-action space-y-3">
                {busy?.task === 'export' && <BusyBar busy={busy} onCancel={onCancel} />}
                <button
                    type="button"
                    className="btn-primary min-h-12 w-full"
                    onClick={() => void run()}
                    disabled={busy !== null || !hasCaptions || (video && !engine)}
                >
                    <DownloadSimple className="size-4" weight="bold" aria-hidden="true" />
                    {video ? 'Save video' : `Save ${kind.toUpperCase()}`}
                </button>
                {/* Mounted before it has text, so screen readers announce the save */}
                <p className="text-center text-gray-600 empty:hidden" role="status">
                    {fresh && (
                        <>
                            Saved {fresh.name} ({formatBytes(fresh.blob.size)}).{' '}
                            <button type="button" onClick={() => download(fresh)} className="link-action">
                                Download again
                            </button>
                        </>
                    )}
                </p>
                {!hasCaptions && <p className="text-[0.9375rem] text-gray-600">Get the captions first.</p>}
            </div>
        </section>
    );
}
