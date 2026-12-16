import { Plus } from '@phosphor-icons/react/dist/ssr';
import { Button } from '@/components/ui/button';
import { DriveLinkImport } from '@/components/shared';
import { StepHeading } from '@/components/tools/step-heading';
import { formatSize } from '@/features/merge-pdf/lib/pdf-utils';
import { pagesWord } from '../lib/pages-word';
import { OrganizeFile } from '../types';

export function FilesSection({
    files,
    pendingLoads,
    onAdd,
    onFile,
}: {
    files: OrganizeFile[];
    pendingLoads: number;
    onAdd: () => void;
    onFile: (file: File) => void;
}) {
    return (
        <section aria-labelledby="organize-files" className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
                <StepHeading step={1}>
                    <span id="organize-files">Choose files</span>
                </StepHeading>
                <Button variant="outline" onClick={onAdd} disabled={pendingLoads > 0} className="h-11">
                    <Plus className="mr-1.5 size-4" weight="bold" aria-hidden="true" />
                    Add PDF
                </Button>
            </div>
            <ul className="flex flex-wrap gap-2 text-sm">
                {files.map((file) => (
                    <li
                        key={file.id}
                        className="flex max-w-full items-center gap-2 rounded-lg border border-gray-200 bg-surface py-1.5 pr-3 pl-1.5"
                    >
                        <span
                            aria-hidden="true"
                            className="grid h-6 min-w-6 shrink-0 place-items-center rounded-md bg-washi-deep px-1 text-xs font-medium text-ink"
                        >
                            {file.label}
                        </span>
                        <span className="min-w-0 truncate text-ink" title={file.name}>
                            <span className="sr-only">{file.label}: </span>
                            {file.name}
                        </span>
                        <span className="shrink-0 font-mono text-xs text-gray-600 tabular-nums">
                            {pagesWord(file.pageSizes.length)}, {formatSize(file.size)}
                        </span>
                    </li>
                ))}
                {pendingLoads > 0 && <li className="py-1.5 text-gray-600">Reading files…</li>}
            </ul>
            <details className="text-sm">
                <summary className="cursor-pointer py-3 text-gray-600 hover:text-ink">
                    Add from a Google Drive link
                </summary>
                <div className="pt-3">
                    <DriveLinkImport onFile={onFile} disabled={pendingLoads > 0} />
                </div>
            </details>
        </section>
    );
}
