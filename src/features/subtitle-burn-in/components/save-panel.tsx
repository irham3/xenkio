'use client';

import { useState } from 'react';
import { DownloadSimple } from '@phosphor-icons/react/dist/ssr';
import { DownloadRows } from '@/components/tools/download-rows';
import { StepHeading } from '@/components/tools/step-heading';
import { Button } from '@/components/ui/button';
import { BusyBar } from '@/features/audio-editor/components/busy-bar';
import { ChoiceCard } from '@/features/audio-editor/components/choice-card';
import type { BusyState } from '@/features/audio-editor/hooks/use-engine-job';
import { formatBytes } from '@/features/audio-editor/lib/formats';
import { downloadAll } from '@/lib/batch-download';
import { useDownloaded } from '@/lib/downloads/use-downloads';
import type { SavedResult, SaveKind } from '../hooks/use-captions';

interface SavePanelProps {
    step: number;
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
export function SavePanel({ step, canBurn, hasCaptions, busy, onCancel, onSave, version }: SavePanelProps) {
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
        <section aria-labelledby="captions-save-heading" className="panel space-y-5 p-5">
            <StepHeading step={step}>
                <span id="captions-save-heading">Save</span>
            </StepHeading>

            <fieldset className="space-y-2">
                <legend className="mb-2 text-sm font-semibold text-ink">Captions as</legend>
                <div className="grid grid-cols-2 gap-2">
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
                    <p className="text-xs text-gray-600">
                        Burned-in text works for languages written in the Latin alphabet for now. A subtitle track shows
                        this language with the viewer&apos;s own fonts.
                    </p>
                )}
                {kind === 'burn' && (
                    <p className="text-xs text-gray-600">
                        The picture is re-encoded with the captions in it. A minute of HD video can take a few minutes
                        on a phone.
                    </p>
                )}
            </fieldset>

            <div className="space-y-3">
                {busy?.task === 'export' && <BusyBar busy={busy} onCancel={onCancel} />}
                <Button
                    type="button"
                    className="w-full gap-2 font-semibold"
                    onClick={() => void run()}
                    disabled={busy !== null || !hasCaptions || (video && !engine)}
                >
                    <DownloadSimple className="size-4" weight="bold" aria-hidden="true" />
                    {video ? 'Save video' : `Save ${kind.toUpperCase()}`}
                </Button>
                {/* Mounted before it has text, so screen readers announce the save */}
                <p className="text-center text-xs text-gray-600 empty:hidden" role="status">
                    {fresh && (
                        <>
                            Saved {fresh.name} ({formatBytes(fresh.blob.size)}).{' '}
                            <button
                                type="button"
                                onClick={() => download(fresh)}
                                className="inline-flex min-h-11 items-center rounded font-medium text-primary-800 underline underline-offset-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                            >
                                Download again
                            </button>
                        </>
                    )}
                </p>
                {!hasCaptions && <p className="text-xs text-gray-600">Get the captions first.</p>}
                {video && <DownloadRows ids={['ffmpeg']} />}
            </div>
        </section>
    );
}
