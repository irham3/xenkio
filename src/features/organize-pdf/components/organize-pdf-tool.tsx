'use client';

import { AddFiles } from '@/components/tools/start-sheet';
import { useDropzone } from '@/lib/file-drop';
import { useBoardActions } from '../hooks/use-board-actions';
import { useBoardDrag } from '../hooks/use-board-drag';
import { useOrganizeSession } from '../hooks/use-organize-session';
import { usePageDrop } from '../hooks/use-page-drop';
import { ArrangeSection } from './arrange-section';
import { DownloadButton } from './download-button';
import { FilesSection } from './files-section';
import { DropOverlay, OpenScreen } from './open-screen';
import { SavePanel } from './save-panel';

const isPdf = (file: File) => file.type === 'application/pdf' || /\.pdf$/i.test(file.name);

export function OrganizePdfTool() {
    const session = useOrganizeSession();
    const { board, files, error, pendingLoads, saving, onDrop, save } = session;
    const { pages } = board;
    const actions = useBoardActions(board, files, session.upright);

    const dropzone = useDropzone({
        onDrop,
        accept: { 'application/pdf': ['.pdf'] },
        noClick: files.length > 0,
        noKeyboard: files.length > 0,
        // usePageDrop handles drops outside the uploader; react-dropzone would swallow them.
        preventDropOnDocument: false,
    });
    const { open } = dropzone;

    const droppingOnPage = usePageDrop(
        (dropped) =>
            void onDrop(
                dropped.filter(isPdf),
                dropped.filter((file) => !isPdf(file)).map((file) => ({ file })),
            ),
    );

    const [dragged, setDragged] = useBoardDrag(files.length, board.undo, board.redo);

    const downloadAll = (compact: boolean) => (
        <DownloadButton
            compact={compact}
            saving={saving}
            disabled={saving || pages.length === 0 || pendingLoads > 0}
            onDownload={() => void save(pages, '')}
        />
    );

    const dropOverlay = droppingOnPage && <DropOverlay hasFiles={files.length > 0} />;

    if (files.length === 0) {
        return (
            <OpenScreen
                dropzone={dropzone}
                onFiles={(added) => void onDrop(added, [])}
                pendingLoads={pendingLoads}
                error={error}
                dropOverlay={dropOverlay}
            />
        );
    }

    const totalSize = files.reduce((sum, file) => sum + file.size, 0);

    return (
        <div
            className="grid gap-8 min-[54rem]:grid-cols-[minmax(0,1fr)_18rem]"
            // A click or key that is not part of a drag lets Motion animate the next reorder again.
            onPointerDownCapture={() => setDragged(false)}
            onKeyDownCapture={(event) => {
                if (event.key !== 'Enter' && event.key !== ' ') setDragged(false);
            }}
        >
            <div className="min-w-0 space-y-6">
                <FilesSection files={files} pendingLoads={pendingLoads} />

                <ArrangeSection
                    board={board}
                    actions={actions}
                    files={files}
                    thumbnail={session.thumbnail}
                    saving={saving}
                    scan={session.scan}
                    droppingOnPage={droppingOnPage}
                    dragged={dragged}
                    onDragStateChange={setDragged}
                    onExtract={() => void save(actions.selectedPages, '-extract')}
                    onFindBlank={session.findBlank}
                    onStopBlankSearch={session.stopBlankSearch}
                    onAdd={open}
                    download={downloadAll(true)}
                />

                <AddFiles
                    dropzone={dropzone}
                    label="Add more PDFs"
                    disabled={pendingLoads > 0}
                    drive={{ onFiles: (added) => void onDrop(added, []) }}
                />
            </div>

            <SavePanel
                outputName={session.outputName}
                onOutputNameChange={session.setOutputName}
                download={downloadAll(false)}
                saving={saving}
                onCancel={session.cancelSave}
                pageCount={pages.length}
                totalSize={totalSize}
                lastSaved={session.lastSaved}
                error={error}
            />
            {dropOverlay}
        </div>
    );
}
