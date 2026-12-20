'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useDropzone } from 'react-dropzone';
import { FileText, Subtitles, UploadSimple, WarningCircle } from '@phosphor-icons/react/dist/ssr';
import { DriveLinkImport } from '@/components/shared';
import { DownloadRows } from '@/components/tools/download-rows';
import { StepHeading } from '@/components/tools/step-heading';
import { Button } from '@/components/ui/button';
import { LanguageSelector } from '@/features/speech-to-text/components/language-selector';
import { DEFAULT_WHISPER_MODEL } from '@/features/speech-to-text/constants';
import { ModelSelector } from '@/features/speech-to-text/components/model-selector';
import type { WhisperPhase } from '@/features/speech-to-text/hooks/use-whisper';
import { useLeaveGuard } from '@/lib/leave-guard';
import { cn } from '@/lib/utils';
import { useCaptions } from '../hooks/use-captions';
import { cueAt } from '../lib/cues';
import { canBurnIn } from '../lib/video';
import { CaptionPreview } from './caption-preview';
import { CueList } from './cue-list';
import { SavePanel } from './save-panel';
import { StyleControls } from './style-controls';

const ACCEPT = {
    'video/*': [],
    'video/mp4': ['.mp4', '.m4v'],
    'video/quicktime': ['.mov'],
    'video/webm': ['.webm'],
    'video/x-matroska': ['.mkv'],
};

function whisperStatus(phase: WhisperPhase, modelProgress: number, progress: number): string | null {
    switch (phase) {
        case 'decoding':
            return 'Reading the sound';
        case 'loading-model':
            return `Starting the speech model ${modelProgress}%`;
        case 'transcribing':
            return `Writing the captions ${progress}%`;
        default:
            return null;
    }
}

/** Adds captions to a video: transcribed on the device or read from a file, edited, styled and saved. */
export function AddCaptions() {
    const tool = useCaptions();
    const { file, cues, style, busy, whisper } = tool;
    const videoRef = useRef<HTMLVideoElement>(null);
    const subtitleInput = useRef<HTMLInputElement>(null);
    const [active, setActive] = useState(-1);
    const transcribing = whisper.phase !== 'idle' || whisper.queue !== null;
    useLeaveGuard(busy !== null, tool.cancel);

    const url = useMemo(() => (file ? URL.createObjectURL(file) : null), [file]);
    useEffect(() => () => (url ? URL.revokeObjectURL(url) : undefined), [url]);

    const { getRootProps, getInputProps, isDragActive, open } = useDropzone({
        onDrop: (files) => files[0] && tool.open(files[0]),
        accept: ACCEPT,
        multiple: false,
        noClick: true,
        noKeyboard: true,
        disabled: busy !== null || transcribing,
        onDropRejected: () => tool.setError('That file type is not supported. Choose an MP4, MOV, WebM or MKV video.'),
    });

    const onTime = useCallback(
        (time: number) => {
            const cue = cueAt(cues, time);
            setActive(cue ? cues.indexOf(cue) : -1);
        },
        [cues],
    );
    const seek = useCallback((time: number) => {
        const video = videoRef.current;
        if (video) video.currentTime = time + 0.01;
    }, []);

    // Stays the same object until something the saved file depends on changes
    const version = useMemo(() => ({ cues, style, file }), [cues, style, file]);
    const status = whisperStatus(whisper.phase, whisper.progress, whisper.transcribeProgress);
    const canBurn = canBurnIn(tool.language);

    return (
        <div {...getRootProps({ className: 'relative w-full space-y-6 outline-none' })}>
            <input {...getInputProps()} aria-label="Choose a video" />
            {isDragActive && file && (
                <div className="pointer-events-none absolute inset-0 z-20 grid place-items-center rounded-3xl border-2 border-dashed border-primary bg-primary-50/90">
                    <p className="text-base font-semibold text-ink">Drop to open this video instead</p>
                </div>
            )}

            {!file || !url ? (
                <section aria-labelledby="captions-open-heading" className="space-y-4">
                    <StepHeading step={1}>
                        <span id="captions-open-heading">Choose a video</span>
                    </StepHeading>
                    <div
                        className={cn(
                            'dropzone flex cursor-pointer flex-col items-center justify-center gap-3 p-8 text-center sm:p-16',
                            isDragActive && 'border-primary bg-primary-100',
                        )}
                        onClick={open}
                        onKeyDown={(event) => {
                            if (event.key === 'Enter' || event.key === ' ') {
                                event.preventDefault();
                                open();
                            }
                        }}
                        role="button"
                        tabIndex={0}
                        aria-describedby="captions-open-formats"
                    >
                        <UploadSimple className="size-8 text-brand" weight="bold" aria-hidden="true" />
                        <p className="text-base font-semibold text-ink">
                            {isDragActive ? 'Drop to open' : 'Drop a video or click to choose'}
                        </p>
                        <p id="captions-open-formats" className="max-w-md text-sm text-gray-600">
                            MP4, MOV, WebM or MKV. The video stays on this device.
                        </p>
                    </div>
                    <DriveLinkImport onFile={tool.open} disabled={busy !== null} />
                </section>
            ) : (
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-dashed border-gray-200 pb-4">
                    <div className="min-w-0 space-y-1">
                        <StepHeading step={1}>Video</StepHeading>
                        <p className="flex flex-wrap items-baseline gap-x-2 pl-9.5 text-sm text-gray-600">
                            <span className="min-w-0 truncate font-medium text-ink">{file.name}</span>
                            {tool.size && (
                                <span className="font-mono tabular-nums">
                                    {tool.size.width}×{tool.size.height}
                                </span>
                            )}
                        </p>
                    </div>
                    <Button type="button" variant="outline" onClick={open} disabled={busy !== null || transcribing}>
                        Open another video
                    </Button>
                </div>
            )}

            {tool.needsEngine && (
                <div className="panel p-4">
                    <DownloadRows ids={['ffmpeg']} />
                    <p className="mt-2 text-xs text-gray-600">
                        Download the engine under Models and engines above, then try again.
                    </p>
                </div>
            )}

            {tool.error && (
                <div
                    role="alert"
                    className="flex items-start gap-3 rounded-lg border border-error-600/40 bg-surface p-3 text-sm text-ink"
                >
                    <WarningCircle className="mt-0.5 size-5 shrink-0 text-error-600" weight="bold" aria-hidden="true" />
                    <p className="min-w-0 flex-1">{tool.error}</p>
                    <button
                        type="button"
                        onClick={() => tool.setError(null)}
                        className="min-h-11 shrink-0 rounded px-2 font-medium text-primary-800 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                    >
                        Dismiss
                    </button>
                </div>
            )}

            {file && url && (
                <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-start">
                    <div className="min-w-0 space-y-6">
                        <section aria-labelledby="captions-words-heading" className="panel space-y-5 p-4 sm:p-5">
                            <StepHeading step={2}>
                                <span id="captions-words-heading">Get the words</span>
                            </StepHeading>
                            <div className="grid gap-4 md:grid-cols-2">
                                <LanguageSelector
                                    value={tool.language}
                                    onChange={tool.setLanguage}
                                    disabled={transcribing}
                                />
                                <ModelSelector value={tool.model} onChange={tool.chooseModel} disabled={transcribing} />
                            </div>
                            <DownloadRows ids={[`whisper-${tool.model ?? DEFAULT_WHISPER_MODEL}`]} compact />
                            <div className="flex flex-wrap items-center gap-3">
                                <Button
                                    type="button"
                                    className="gap-2 font-semibold"
                                    onClick={tool.transcribe}
                                    disabled={transcribing || !whisper.modelSaved || busy !== null}
                                >
                                    <Subtitles className="size-4" weight="bold" aria-hidden="true" />
                                    {cues.length > 0 ? 'Transcribe again' : 'Transcribe the video'}
                                </Button>
                                <Button
                                    type="button"
                                    variant="outline"
                                    className="gap-2"
                                    onClick={() => subtitleInput.current?.click()}
                                    disabled={transcribing}
                                >
                                    <FileText className="size-4" weight="bold" aria-hidden="true" />
                                    Use an SRT or VTT file
                                </Button>
                                <input
                                    ref={subtitleInput}
                                    type="file"
                                    accept=".srt,.vtt,application/x-subrip,text/vtt"
                                    className="hidden"
                                    aria-hidden="true"
                                    tabIndex={-1}
                                    onChange={(event) => {
                                        const chosen = event.target.files?.[0];
                                        event.target.value = '';
                                        if (chosen) void tool.importSubtitles(chosen);
                                    }}
                                />
                            </div>
                            <p className="text-sm text-gray-600" role="status">
                                {status ??
                                    (cues.length > 0
                                        ? `${cues.length} captions. Check them below while the video plays.`
                                        : 'Check the timing and wording before exporting your video.')}
                            </p>
                        </section>

                        <section aria-labelledby="captions-check-heading" className="panel space-y-5 p-4 sm:p-5">
                            <StepHeading step={3}>
                                <span id="captions-check-heading">Check and style</span>
                            </StepHeading>
                            <CaptionPreview
                                videoRef={videoRef}
                                url={url}
                                size={tool.size}
                                onSize={tool.setSize}
                                cues={cues}
                                style={style}
                                language={tool.language}
                                onTime={onTime}
                            />
                            <StyleControls style={style} onChange={tool.changeStyle} />
                            {cues.length > 0 && (
                                <div className="space-y-2 border-t border-dashed border-gray-200 pt-5">
                                    <h3 className="text-sm font-semibold text-ink">Captions</h3>
                                    <p className="text-xs text-gray-600">
                                        Fix any word, change the times in seconds, or press a time to play from there.
                                    </p>
                                    <CueList
                                        cues={cues}
                                        active={active}
                                        onSeek={seek}
                                        onEdit={tool.editCue}
                                        onRemove={tool.removeCue}
                                    />
                                </div>
                            )}
                        </section>
                    </div>

                    <div className="lg:sticky lg:top-24">
                        <SavePanel
                            key={file.name}
                            step={4}
                            canBurn={canBurn}
                            hasCaptions={cues.length > 0}
                            busy={busy}
                            onCancel={tool.cancel}
                            onSave={tool.save}
                            version={version}
                        />
                    </div>
                </div>
            )}
        </div>
    );
}
