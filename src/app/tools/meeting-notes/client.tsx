'use client';

import { useSyncExternalStore } from 'react';
import { Progress } from '@/components/ui/progress';
import { Button } from '@/components/ui/button';
import { RecordView } from '@/features/meeting-notes/components/record-view';
import { ReviewView } from '@/features/meeting-notes/components/review-view';
import { SetupView } from '@/features/meeting-notes/components/setup-view';
import { useMeeting, type RunSettings } from '@/features/meeting-notes/hooks/use-meeting';
import { useMeetingSettings } from '@/features/meeting-notes/hooks/use-meeting-settings';
import { canCaptureCall } from '@/features/meeting-notes/lib/capture';
import { requiredModels, type ModelOption } from '@/features/meeting-notes/lib/models';
import { useDownloads } from '@/lib/downloads/use-downloads';

const noSubscription = () => () => {};

export default function MeetingNotesClient() {
    const meeting = useMeeting();
    const { settings, update, models, builtin } = useMeetingSettings();
    const callSupported = useSyncExternalStore(noSubscription, canCaptureCall, () => false);

    const pick = (id: string): ModelOption | null =>
        models?.speech.find((option) => option.id === id && option.supported) ?? null;

    const runSettings = (): RunSettings => ({
        language: settings.language.split('-')[0],
        live: pick(settings.live),
        // With live text off, something still has to write the transcript.
        final: pick(settings.final) ?? (pick(settings.live) ? null : pick('base')),
        separateSpeakers: settings.separateSpeakers,
        speakerCount: settings.speakers === 'auto' ? undefined : Number(settings.speakers),
    });

    const run = runSettings();
    const idsFor = (source: 'record' | 'file') => requiredModels(run, source).map((model) => model.downloadId);
    const notesModel = models?.notes.find((option) => option.id === settings.notes && option.supported);
    const recordIds = models ? idsFor('record') : [];
    const { items } = useDownloads(notesModel ? [...recordIds, notesModel.downloadId] : recordIds);
    const isMissing = (id: string) => items[id] !== undefined && items[id].status !== 'saved';
    const saved = (source: 'record' | 'file') =>
        models !== null && idsFor(source).every((id) => items[id]?.status === 'saved');

    const startOver = () => {
        if (window.confirm('Discard this meeting? Download anything you want to keep first.')) meeting.reset();
    };

    return (
        <div className="mx-auto w-full max-w-[74rem] px-4 py-8 sm:px-8">
            {meeting.phase === 'idle' && (
                <SetupView
                    settings={settings}
                    onChange={update}
                    speech={models?.speech ?? null}
                    notes={models?.notes ?? null}
                    callSupported={callSupported}
                    missingIds={recordIds.filter(isMissing)}
                    fileMissingIds={models ? idsFor('file').filter(isMissing) : []}
                    builtin={builtin}
                    notesDownloadId={notesModel && isMissing(notesModel.downloadId) ? notesModel.downloadId : undefined}
                    canRecord={saved('record')}
                    canOpen={saved('file')}
                    onRecord={() =>
                        void meeting.record(run, {
                            mic: settings.mic,
                            call: settings.call && callSupported,
                        })
                    }
                    onFile={(file) => void meeting.openFile(file, run)}
                />
            )}
            {(meeting.phase === 'starting' || meeting.phase === 'recording' || meeting.phase === 'paused') && (
                <RecordView meeting={meeting} live={settings.live !== 'none'} />
            )}
            {meeting.phase === 'processing' && (
                <section className="panel mx-auto max-w-xl space-y-4 p-6">
                    <h2 className="text-lg font-semibold text-ink">Preparing your transcript</h2>
                    <p role="status" className="text-sm text-gray-600">
                        {meeting.task?.label ?? 'Working…'}
                        {meeting.task?.percent != null && `: ${meeting.task.percent}%`}
                    </p>
                    <Progress value={meeting.task?.percent ?? 0} aria-label="Progress" />
                    <p className="text-sm text-gray-600">Keep this tab open. Long meetings take a while.</p>
                    <Button variant="outline" onClick={startOver}>
                        Cancel
                    </Button>
                </section>
            )}
            {meeting.phase === 'review' && (
                <ReviewView
                    meeting={meeting}
                    settings={settings}
                    onChange={update}
                    notesModels={models?.notes ?? null}
                    builtin={builtin}
                    speechModels={models?.speech ?? null}
                    onNew={startOver}
                />
            )}
        </div>
    );
}
