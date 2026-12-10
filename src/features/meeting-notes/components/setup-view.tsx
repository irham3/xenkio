'use client';

import { useRef } from 'react';
import { Microphone, UploadSimple } from '@phosphor-icons/react/dist/ssr';
import { DownloadRows } from '@/components/tools/download-rows';
import { StepHeading } from '@/components/tools/step-heading';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { LanguageSelector } from '@/features/speech-to-text/components/language-selector';
import { useDownloads } from '@/lib/downloads/use-downloads';
import type { MeetingSettings } from '../hooks/use-meeting-settings';
import type { ModelOption } from '../lib/models';
import { VOICE_MODEL } from '../lib/models';
import { ModelPicker } from './model-picker';
import { OllamaPanel } from './ollama-panel';

interface SetupViewProps {
    settings: MeetingSettings;
    onChange: (changes: Partial<MeetingSettings>) => void;
    speech: ModelOption[] | null;
    notes: ModelOption[] | null;
    callSupported: boolean;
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

export function SetupView({ settings, onChange, speech, notes, callSupported, onRecord, onFile }: SetupViewProps) {
    const fileRef = useRef<HTMLInputElement>(null);
    const call = settings.call && callSupported;
    // What recording will load. Notes can be downloaded later, so they do not hold it back.
    const needed = [
        ...(speech ?? [])
            .filter((option) => option.supported && (option.id === settings.live || option.id === settings.final))
            .map((option) => option.spec.download),
        ...(settings.separateSpeakers ? [VOICE_MODEL.download] : []),
    ];
    const { items } = useDownloads(needed);
    const downloaded = speech !== null && needed.every((id) => items[id]?.status === 'saved');
    const ready = downloaded && (settings.mic || call);

    return (
        <div className="grid items-start gap-6 lg:grid-cols-[22rem_minmax(0,1fr)]">
            <section className="panel space-y-5 p-5">
                <StepHeading step={1}>Record</StepHeading>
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
                {speech && !downloaded && (
                    <p role="status" className="text-sm text-gray-700">
                        Press Download on each chosen model first.
                    </p>
                )}
                <div className="flex flex-col gap-2">
                    <Button size="lg" onClick={onRecord} disabled={!ready}>
                        <Microphone className="mr-2 size-4" weight="bold" />
                        Start recording
                    </Button>
                    <Button variant="outline" onClick={() => fileRef.current?.click()} disabled={!downloaded}>
                        <UploadSimple className="mr-2 size-4" weight="bold" />
                        Open a recording
                    </Button>
                    <input
                        ref={fileRef}
                        type="file"
                        accept="audio/*,video/*"
                        className="hidden"
                        aria-label="Audio or video recording of a meeting"
                        onChange={(event) => {
                            const file = event.target.files?.[0];
                            if (file) onFile(file);
                            event.target.value = '';
                        }}
                    />
                </div>
            </section>

            <section className="panel space-y-6 p-5">
                <div>
                    <StepHeading step={2}>Choose the models</StepHeading>
                    <p className="mt-2 max-w-[65ch] text-sm text-gray-600">
                        Download a model once and it works offline. Your audio and text stay on this device.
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
                                extra={{ value: 'none', label: 'Off, transcribe afterwards' }}
                            />
                            <ModelPicker
                                legend="Final transcript"
                                hint="Rewrites the text after you stop."
                                name="meeting-final"
                                options={speech}
                                value={settings.final}
                                onChange={(final) => onChange({ final })}
                                extra={{ value: 'none', label: 'Keep the live text' }}
                            />
                            <div className="space-y-2">
                                <ModelPicker
                                    legend="Notes and mind map"
                                    hint="Used when you ask for notes."
                                    name="meeting-notes"
                                    options={notes}
                                    value={settings.notes}
                                    onChange={(value) => onChange({ notes: value })}
                                    extra={{ value: 'ollama', label: 'Ollama on this computer' }}
                                />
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
                                <div className="space-y-3">
                                    <Select
                                        value={settings.speakers}
                                        onValueChange={(speakers) => onChange({ speakers })}
                                    >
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
                                    <DownloadRows ids={[VOICE_MODEL.download]} compact />
                                </div>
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
