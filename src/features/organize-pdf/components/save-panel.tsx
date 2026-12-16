import type { ReactNode } from 'react';
import { Trash } from '@phosphor-icons/react/dist/ssr';
import { Button } from '@/components/ui/button';
import { StepHeading } from '@/components/tools/step-heading';
import { formatSize } from '@/features/merge-pdf/lib/pdf-utils';

export function SavePanel({
    outputName,
    onOutputNameChange,
    download,
    saving,
    onCancel,
    pageCount,
    totalSize,
    lastSaved,
    error,
    onClear,
}: {
    outputName: string;
    onOutputNameChange: (name: string) => void;
    download: ReactNode;
    saving: boolean;
    onCancel: () => void;
    pageCount: number;
    totalSize: number;
    lastSaved: { name: string; size: number } | null;
    error: string | null;
    onClear: () => void;
}) {
    return (
        <aside className="lg:col-span-1">
            <section aria-labelledby="organize-save" className="panel space-y-4 p-5 lg:sticky lg:top-24">
                <StepHeading step={3}>
                    <span id="organize-save">Download</span>
                </StepHeading>
                <div className="space-y-2">
                    <label htmlFor="organize-name" className="block text-sm font-medium text-ink">
                        File name
                    </label>
                    <div className="flex items-center gap-2">
                        <input
                            id="organize-name"
                            name="fileName"
                            value={outputName}
                            onChange={(event) => onOutputNameChange(event.target.value)}
                            className="field min-w-0 flex-1"
                            spellCheck={false}
                            autoComplete="off"
                        />
                        <span className="font-mono text-sm text-gray-600">.pdf</span>
                    </div>
                </div>
                {download}
                {saving && (
                    <Button variant="outline" className="h-11 w-full" onClick={onCancel}>
                        Cancel
                    </Button>
                )}
                <dl className="space-y-1.5 text-sm">
                    <div className="flex justify-between gap-2 border-b border-dashed border-gray-200 pb-1.5">
                        <dt className="text-gray-600">Pages</dt>
                        <dd className="font-mono text-ink tabular-nums">{pageCount}</dd>
                    </div>
                    <div className="flex justify-between gap-2 border-b border-dashed border-gray-200 pb-1.5">
                        <dt className="text-gray-600">Files in</dt>
                        <dd className="font-mono text-ink tabular-nums">{formatSize(totalSize)}</dd>
                    </div>
                    {lastSaved && (
                        <div className="flex justify-between gap-2">
                            <dt className="min-w-0 truncate text-gray-600" title={lastSaved.name}>
                                Saved {lastSaved.name}
                            </dt>
                            <dd className="shrink-0 font-mono text-ink tabular-nums">{formatSize(lastSaved.size)}</dd>
                        </div>
                    )}
                </dl>
                {error && (
                    <p role="alert" className="text-sm text-error-600">
                        {error}
                    </p>
                )}
                <Button variant="ghost" onClick={onClear} className="h-11 w-full text-gray-600 hover:text-error-600">
                    <Trash className="mr-2 size-4" weight="bold" aria-hidden="true" />
                    Clear all
                </Button>
            </section>
        </aside>
    );
}
