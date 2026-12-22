'use client';

import { useState } from 'react';
import { Microphone } from '@phosphor-icons/react/dist/ssr';
import { DownloadRows } from '@/components/tools/download-rows';
import { Leaf, Spread } from '@/components/tools/spread';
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
    fileMissingIds: string[];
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
            <label htmlFor={id}>
                <span className="block font-medium text-ink">{label}</span>
                <span className="block text-[0.9375rem] text-gray-600">{hint}</span>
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
        fileMissingIds,
        notesDownloadId,
        canRecord,
        canOpen,
        onRecord,
        onFile,
    } = props;
    const [file, setFile] = useState<File | null>(null);
    const call = settings.call && callSupported;
    const required = file ? fileMissingIds : missingIds;
    const ready = speech !== null && (settings.mic || call);

    return (
        <Spread>
            <Leaf title="Record or open a file">
                <div className="flex items-center gap-4">
                    <button
                        type="button"
                        onClick={onRecord}
                        disabled={!ready || !canRecord}
                        aria-label="Start recording"
                        className="flex size-20 shrink-0 cursor-pointer items-center justify-center rounded-full bg-solid text-white disabled:cursor-not-allowed disabled:opacity-40"
                    >
                        <Microphone className="size-8" weight="fill" aria-hidden="true" />
                    </button>
                    <div>
                        <p className="text-lg font-semibold text-ink">Start recording</p>
                        <p className="text-gray-600">Tell everyone that you are recording before you start.</p>
                    </div>
                </div>
                {!settings.mic && !call && (
                    <p role="status" className="text-error-600">
                        Turn on the microphone or call audio to record.
                    </p>
                )}
                {required.length > 0 && <DownloadRows ids={required} compact />}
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
                <LanguageSelector value={settings.language} onChange={(language) => onChange({ language })} />
                <FileUpload file={file} onChoose={setFile} ready={canOpen} onTranscribe={onFile} />
            </Leaf>

            <Leaf title="Models">
                <p className="max-w-[65ch] text-gray-600">
                    Download each model once, then it works offline. Your audio and text stay on this device.
                </p>
                {speech && notes ? (
                    <details open={!canRecord}>
                        <summary className="flex min-h-11 cursor-pointer items-center font-medium text-ink underline underline-offset-4">
                            {canRecord ? 'Ready. Change models' : 'Choose the models'}
                        </summary>
                        <div className="space-y-6 pt-3">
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
                    </details>
                ) : (
                    <p role="status" className="text-gray-600">
                        Checking what this device can run…
                    </p>
                )}
                {speech && notes && (
                    <div className="space-y-3">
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
                )}
            </Leaf>
        </Spread>
    );
}
