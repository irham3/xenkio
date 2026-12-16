'use client';

import { useState } from 'react';
import { Microphone } from '@phosphor-icons/react/dist/ssr';
import { DownloadRows } from '@/components/tools/download-rows';
import { StepHeading } from '@/components/tools/step-heading';
import { Button } from '@/components/ui/button';
import { GEMMA_LINKS } from '@/data/credits';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { LanguageSelector } from '@/features/speech-to-text/components/language-selector';
import type { BuiltinAI } from '../hooks/use-builtin-ai';
import type { MeetingSettings } from '../hooks/use-meeting-settings';
import { otherNoteWriters, type ModelOption } from '../lib/models';
import { BuiltinPanel } from './builtin-panel';
import { FileUpload } from './file-upload';
import { ModelPicker } from './model-picker';
import { OllamaPanel } from './ollama-panel';

interface SetupViewProps {
    settings: MeetingSettings;
    onChange: (changes: Partial<MeetingSettings>) => void;
    speech: ModelOption[] | null;
    notes: ModelOption[] | null;
    callSupported: boolean;
    builtin: BuiltinAI;
    /** Models that recording or opening a file needs, while any of them is not saved. */
    missingIds: string[];
    notesDownloadId?: string;
    /** Whether the models each way of starting needs are saved. */
    canRecord: boolean;
    canOpen: boolean;
    onRecord: () => void;
    onFile: (file: File) => void;
}

function Toggle({
    id,
    label,
    hint,
    checked,
    onChange,
    disabled,
}: {
    id: string;
    label: string;
    hint: string;
    checked: boolean;
    onChange: (value: boolean) => void;
    disabled?: boolean;
}) {
    return (
        <div className="flex items-start justify-between gap-4">
            <label htmlFor={id} className="text-sm">
                <span className="block font-medium text-ink">{label}</span>
                <span className="block text-gray-600">{hint}</span>
            </label>
            <Switch id={id} checked={checked} onCheckedChange={onChange} disabled={disabled} />
        </div>
    );
}

export function SetupView(props: SetupViewProps) {
    const {
        settings,
        onChange,
        speech,
        notes,
        callSupported,
        builtin,
        missingIds,
        notesDownloadId,
        canRecord,
        canOpen,
        onRecord,
        onFile,
    } = props;
    const [file, setFile] = useState<File | null>(null);
    const call = settings.call && callSupported;
    const ready = speech !== null && (settings.mic || call);

    return (
        <div className="grid items-start gap-6 lg:grid-cols-[22rem_minmax(0,1fr)]">
            {/* Above both steps, so the buttons that unlock the page show without scrolling. */}
            {missingIds.length > 0 && (
                <section aria-labelledby="meeting-downloads" className="panel space-y-3 p-5 lg:col-span-2">
                    <div className="flex flex-wrap items-baseline gap-x-3">
                        <h2 id="meeting-downloads" className="text-lg font-semibold text-ink">
                            Download these to start
                        </h2>
                        <p className="text-sm text-gray-600">Needed once. After that they work offline.</p>
                    </div>
                    <DownloadRows
                        ids={missingIds}
                        compact
                        className="md:grid md:grid-cols-3 md:items-start md:gap-x-8 md:divide-y-0 md:[&>li]:py-0"
                    />
                </section>
            )}
            <section className="panel space-y-5 p-5">
                <StepHeading step={1}>Record or open a file</StepHeading>
                <LanguageSelector value={settings.language} onChange={(language) => onChange({ language })} />
                <Toggle
                    id="meeting-mic"
                    label="My microphone"
                    hint="Your voice, or everyone in the room."
                    checked={settings.mic}
                    onChange={(mic) => onChange({ mic })}
                />
                <Toggle
                    id="meeting-call"
                    label="Call audio"
                    hint={
                        callSupported
                            ? 'The others on Meet or Zoom in a browser tab. Pick the tab and share its audio. Wear headphones.'
                            : 'This browser cannot share audio. Use Chrome or Edge on a computer for online calls.'
                    }
                    checked={call}
                    onChange={(value) => onChange({ call: value })}
                    disabled={!callSupported}
                />
                <p className="rounded-xl bg-washi-deep p-3 text-sm text-gray-700">
                    Tell everyone that you are recording before you start.
                </p>
                {!settings.mic && !call && (
                    <p role="status" className="text-sm text-danger">
                        Turn on the microphone or call audio to record.
                    </p>
                )}
                {missingIds.length > 0 && (
                    <p role="status" className="text-sm text-gray-700">
                        Download the models at the top of the page first.
                    </p>
                )}
                <Button
                    size="lg"
                    className="w-full"
                    variant={file ? 'outline' : 'default'}
                    onClick={onRecord}
                    disabled={!ready || !canRecord}
                >
                    <Microphone className="mr-2 size-4" weight="bold" />
                    Start recording
                </Button>
                <FileUpload file={file} onChoose={setFile} ready={canOpen} onTranscribe={onFile} />
            </section>

            <section className="panel space-y-6 p-5">
                <div>
                    <StepHeading step={2}>Choose the models</StepHeading>
                    <p className="mt-2 max-w-[65ch] text-sm text-gray-600">
                        Download each model once, then it works offline. Your audio and text stay on this device.
                    </p>
                </div>
                {speech && notes ? (
                    <>
                        <div className="grid items-start gap-6 xl:grid-cols-3">
                            <ModelPicker
                                legend="Live text"
                                hint="Shown while you record."
                                name="meeting-live"
                                options={speech}
                                value={settings.live}
                                onChange={(live) => onChange({ live })}
                                extras={[{ value: 'none', label: 'Off, transcribe afterwards' }]}
                            />
                            <ModelPicker
                                legend="Final transcript"
                                hint="Rewrites the text after you stop."
                                name="meeting-final"
                                options={speech}
                                value={settings.final}
                                onChange={(final) => onChange({ final })}
                                extras={[{ value: 'none', label: 'Keep the live text' }]}
                            />
                            <div className="space-y-2">
                                <ModelPicker
                                    legend="Notes and mind map"
                                    hint="Used when you ask for notes."
                                    name="meeting-notes"
                                    options={notes}
                                    value={settings.notes}
                                    onChange={(value) => onChange({ notes: value })}
                                    extras={otherNoteWriters(builtin.availability)}
                                />
                                {settings.notes === 'gemma3-1b' && (
                                    <p className="text-xs text-gray-600">
                                        Gemma is provided under the{' '}
                                        <a className="underline" href={GEMMA_LINKS.terms}>
                                            Gemma Terms of Use
                                        </a>{' '}
                                        and its{' '}
                                        <a className="underline" href={GEMMA_LINKS.prohibitedUse}>
                                            Prohibited Use Policy
                                        </a>
                                        .
                                    </p>
                                )}
                                {settings.notes === 'builtin' && <BuiltinPanel builtin={builtin} />}
                                {notesDownloadId && <DownloadRows ids={[notesDownloadId]} compact />}
                                {settings.notes === 'ollama' && (
                                    <OllamaPanel
                                        model={settings.ollamaModel}
                                        onChange={(ollamaModel) => onChange({ ollamaModel })}
                                    />
                                )}
                            </div>
                        </div>
                        <div className="space-y-3 border-t border-gray-200 pt-5">
                            <Toggle
                                id="meeting-speakers"
                                label="Tell speakers apart"
                                hint="Labels each sentence by voice after you stop. You can rename and correct them."
                                checked={settings.separateSpeakers}
                                onChange={(separateSpeakers) => onChange({ separateSpeakers })}
                            />
                            {settings.separateSpeakers && (
                                <Select value={settings.speakers} onValueChange={(speakers) => onChange({ speakers })}>
                                    <SelectTrigger
                                        className="h-11 w-56 rounded-xl border-gray-300 bg-surface text-ink"
                                        aria-label="Number of voices"
                                    >
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent className="z-[100] border bg-surface text-ink shadow-medium">
                                        <SelectItem value="auto">Count voices for me</SelectItem>
                                        {[2, 3, 4, 5, 6, 7, 8].map((n) => (
                                            <SelectItem key={n} value={String(n)}>
                                                {n} voices
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            )}
                        </div>
                    </>
                ) : (
                    <p role="status" className="text-sm text-gray-600">
                        Checking what this device can run…
                    </p>
                )}
            </section>
        </div>
    );
}
