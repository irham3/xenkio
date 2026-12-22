'use client';

import { useId, useRef } from 'react';
import { useDropzone } from '@/lib/file-drop';
import { toast } from 'sonner';
import { useEditActions } from '../hooks/use-edit-actions';
import { useEditorShortcuts } from '../hooks/use-editor-shortcuts';
import { useFrameExport } from '../hooks/use-frame-export';
import { useHistory } from '../hooks/use-history';
import { useVideoSession } from '../hooks/use-video-session';
import type { Edit } from '../types';
import { AdjustSection, FramesSection } from './adjust-sections';
import { CutSection, OpenScreen, ShortcutsHelp, VideoSection } from './editor-sections';
import { ExportPanel } from './export-panel';
import type { PreviewHandle } from './preview';

const ACCEPT = { 'video/*': ['.mp4', '.m4v', '.mov', '.webm', '.mkv'] };

const BLANK: Edit = {
    start: 0,
    end: 0,
    crop: null,
    aspect: 'free',
    rotation: 0,
    flipH: false,
    flipV: false,
    speed: 1,
    volume: 1,
    muted: false,
    resize: null,
    format: 'mp4',
    exact: false,
};

export function VideoEditor() {
    const history = useHistory<Edit>(BLANK);
    const edit = history.value;
    const previewRef = useRef<PreviewHandle>(null);
    const volumeId = useId();

    const {
        file,
        info,
        src,
        opening,
        openError,
        thumbnails,
        current,
        setCurrent,
        exportState,
        setExportState,
        exporting,
        abortRef,
        open,
        runExport,
    } = useVideoSession(history);

    const dropzone = useDropzone({
        accept: ACCEPT,
        multiple: false,
        // The dropzone box and the buttons open the picker themselves
        noClick: true,
        noKeyboard: true,
        disabled: exporting || opening,
        onDropAccepted: ([dropped]) => void open(dropped),
        onDropRejected: () => toast.error('Choose an MP4, MOV, WebM or MKV video.'),
    });

    const { getRootProps, getInputProps, isDragActive, open: browse } = dropzone;

    const update = history.update;
    const { setCut, setIn, setOut, chooseAspect, rotate, onCrop } = useEditActions(info, edit, update);
    const frames = useFrameExport(file, info, edit, current);
    useEditorShortcuts({ info, current, exporting, setIn, setOut, history, previewRef });

    return (
        // Before a video is open the start sheet takes the drop itself.
        <div
            {...(info && file ? getRootProps({ role: undefined, tabIndex: -1 }) : {})}
            className="relative w-full space-y-6 outline-none"
        >
            {info && file && <input {...getInputProps()} aria-label="Video file" />}
            {isDragActive && file && (
                <div className="pointer-events-none absolute inset-0 z-30 grid place-items-center rounded-3xl border-2 border-dashed border-primary bg-primary-50/90">
                    <p className="text-lg font-medium text-ink">Drop to open this video instead</p>
                </div>
            )}

            {!info || !file || !src ? (
                <OpenScreen
                    dropzone={dropzone}
                    opening={opening}
                    openError={openError}
                    onFile={(next) => void open(next)}
                />
            ) : (
                <div className="grid gap-x-10 gap-y-8 min-[54rem]:grid-cols-[minmax(0,1fr)_20rem]">
                    <div className="min-w-0 space-y-6">
                        {openError && (
                            <p role="alert" className="font-medium text-red-700">
                                {openError}
                            </p>
                        )}
                        <VideoSection
                            info={info}
                            src={src}
                            edit={edit}
                            current={current}
                            onTime={setCurrent}
                            onCrop={onCrop}
                            previewRef={previewRef}
                            history={history}
                            exporting={exporting}
                            browse={browse}
                        />

                        <CutSection
                            info={info}
                            edit={edit}
                            current={current}
                            thumbnails={thumbnails}
                            previewRef={previewRef}
                            setCut={setCut}
                            setIn={setIn}
                            setOut={setOut}
                            onExact={(exact) => update((e) => ({ ...e, exact }))}
                        />

                        <ShortcutsHelp />
                    </div>

                    <div className="min-w-0 space-y-6 border-t border-dashed border-gray-300 pt-6 min-[54rem]:border-t-0 min-[54rem]:border-l min-[54rem]:pt-0 min-[54rem]:pl-8">
                        <AdjustSection
                            info={info}
                            edit={edit}
                            update={update}
                            chooseAspect={chooseAspect}
                            rotate={rotate}
                            exporting={exporting}
                            volumeId={volumeId}
                        />

                        <ExportPanel
                            info={info}
                            edit={edit}
                            state={exportState}
                            onUpdate={(change) => update(change)}
                            onExport={() => void runExport()}
                            onCancel={() => abortRef.current?.abort()}
                            onRetry={() => setExportState({ status: 'idle' })}
                        />

                        <FramesSection {...frames} current={current} volumeId={volumeId} />
                    </div>
                </div>
            )}
        </div>
    );
}
