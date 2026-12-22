'use client';

import { StartSheet } from '@/components/tools/start-sheet';
import { SubtitleScene } from './subtitle-scene';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useDropzone } from 'react-dropzone';
import { FileText, Subtitles } from '@phosphor-icons/react/dist/ssr';
import { DownloadRows } from '@/components/tools/download-rows';
import { LanguageSelector } from '@/features/speech-to-text/components/language-selector';
import { DEFAULT_WHISPER_MODEL } from '@/features/speech-to-text/constants';
import { ModelSelector } from '@/features/speech-to-text/components/model-selector';
import type { WhisperPhase } from '@/features/speech-to-text/hooks/use-whisper';
import { useLeaveGuard } from '@/lib/leave-guard';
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

    const dropzone = useDropzone({
        onDrop: (files) => files[0] && tool.open(files[0]),
        accept: ACCEPT,
        multiple: false,
        noClick: true,
        noKeyboard: true,
        disabled: busy !== null || transcribing,
        onDropRejected: () => tool.setError('That file type is not supported. Choose an MP4, MOV, WebM or MKV video.'),
    });

    const { getRootProps, getInputProps, isDragActive, open } = dropzone;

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
        // Before a video is open the start sheet takes the drop itself.
        <div {...(file ? getRootProps() : {})} className="relative w-full space-y-6 outline-none">
            {file && <input {...getInputProps()} aria-label="Choose a video" />}
            {isDragActive && file && (
                <div className="pointer-events-none absolute inset-0 z-20 grid place-items-center rounded-3xl border-2 border-dashed border-primary bg-primary-50/90">
                    <p className="text-base font-semibold text-ink">Drop to open this video instead</p>
                </div>
            )}

            {!file || !url ? (
                <StartSheet
                    dropzone={dropzone}
                    title="Drop a video to caption"
                    hint="MP4, MOV, WebM or MKV. The video stays on this device"
                    action="Choose a video"
                    onFiles={(files) => files[0] && tool.open(files[0])}
                    disabled={busy !== null}
                    scene={<SubtitleScene />}
                />
            ) : null}

            {tool.needsEngine && (
                <div>
                    <DownloadRows ids={['ffmpeg']} />
                    <p className="text-gray-600">Download the engine under Models and engines above, then try again.</p>
                </div>
            )}

            {tool.error && (
                <div role="alert" className="flex items-start gap-3 bg-error-50 px-4 py-2 text-error-600">
                    <p className="min-w-0 flex-1 py-2">{tool.error}</p>
                    <button type="button" onClick={() => tool.setError(null)} className="link-action">
                        Dismiss
                    </button>
                </div>
            )}

            {file && url && (
                <div className="grid gap-x-10 gap-y-8 min-[54rem]:grid-cols-[minmax(0,1fr)_20rem] min-[54rem]:items-start">
                    <div className="min-w-0 space-y-4">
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
                        <div className="flex flex-wrap items-center justify-between gap-3">
                            <p className="min-w-0 text-[0.9375rem] break-all text-gray-600 tabular-nums">
                                {file.name}
                                {tool.size && `, ${tool.size.width}×${tool.size.height}`}
                            </p>
                            <button
                                type="button"
                                className="btn-secondary"
                                onClick={open}
                                disabled={busy !== null || transcribing}
                            >
                                Choose another video
                            </button>
                        </div>
                        {cues.length > 0 && (
                            <section className="space-y-2 border-t border-dashed border-gray-300 pt-5">
                                <h2 className="text-xl font-semibold text-ink">Captions</h2>
                                <p className="text-[0.9375rem] text-gray-600">
                                    Fix any word, change the times in seconds, or press a time to play from there.
                                </p>
                                <CueList
                                    cues={cues}
                                    active={active}
                                    onSeek={seek}
                                    onEdit={tool.editCue}
                                    onRemove={tool.removeCue}
                                />
                            </section>
                        )}
                    </div>

                    <div className="min-w-0 space-y-6 border-t border-dashed border-gray-300 pt-6 min-[54rem]:border-t-0 min-[54rem]:border-l min-[54rem]:pt-0 min-[54rem]:pl-8">
                        <section aria-labelledby="captions-words-heading" className="space-y-4">
                            <h2 id="captions-words-heading" className="text-xl font-semibold text-ink">
                                Get the words
                            </h2>
                            <LanguageSelector
                                value={tool.language}
                                onChange={tool.setLanguage}
                                disabled={transcribing}
                            />
                            <ModelSelector value={tool.model} onChange={tool.chooseModel} disabled={transcribing} />
                            <DownloadRows ids={[`whisper-${tool.model ?? DEFAULT_WHISPER_MODEL}`]} compact />
                            <div className="flex flex-col items-stretch gap-2">
                                <button
                                    type="button"
                                    className={cues.length > 0 ? 'btn-secondary' : 'btn-primary min-h-12'}
                                    onClick={tool.transcribe}
                                    disabled={transcribing || !whisper.modelSaved || busy !== null}
                                >
                                    <Subtitles className="size-4" weight="bold" aria-hidden="true" />
                                    {cues.length > 0 ? 'Transcribe again' : 'Transcribe the video'}
                                </button>
                                <button
                                    type="button"
                                    className="btn-secondary"
                                    onClick={() => subtitleInput.current?.click()}
                                    disabled={transcribing}
                                >
                                    <FileText className="size-4" weight="bold" aria-hidden="true" />
                                    Use an SRT or VTT file
                                </button>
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
                            <p className="text-[0.9375rem] text-gray-600" role="status">
                                {status ??
                                    (cues.length > 0
                                        ? `${cues.length} captions. Check them while the video plays.`
                                        : 'Check the timing and wording before exporting your video.')}
                            </p>
                        </section>

                        <section
                            aria-labelledby="captions-style-heading"
                            className="space-y-4 border-t border-dashed border-gray-300 pt-5"
                        >
                            <h2 id="captions-style-heading" className="text-xl font-semibold text-ink">
                                Style
                            </h2>
                            <StyleControls style={style} onChange={tool.changeStyle} />
                        </section>

                        <div className="border-t border-dashed border-gray-300 pt-5">
                            <SavePanel
                                key={file.name}
                                canBurn={canBurn}
                                hasCaptions={cues.length > 0}
                                busy={busy}
                                onCancel={tool.cancel}
                                onSave={tool.save}
                                version={version}
                            />
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
