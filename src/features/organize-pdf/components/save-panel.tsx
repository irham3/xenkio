import type { ReactNode } from 'react';
import { ErrorSlip } from '@/components/tools/spread';
import { formatSize } from '@/features/merge-pdf/lib/pdf-utils';
import { pagesWord } from '../lib/pages-word';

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
}) {
    return (
        <aside>
            <section aria-labelledby="organize-save" className="space-y-4 min-[54rem]:sticky min-[54rem]:top-24">
                <h2 id="organize-save" className="text-xl font-semibold text-ink">
                    Save the new PDF
                </h2>
                <div className="space-y-2">
                    <label htmlFor="organize-name" className="block font-medium text-ink">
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
                        <span className="text-gray-600">.pdf</span>
                    </div>
                </div>
                {download}
                {saving && (
                    <button type="button" className="btn-secondary w-full" onClick={onCancel}>
                        Cancel
                    </button>
                )}
                <p className="text-gray-700 tabular-nums">
                    {pagesWord(pageCount)} from {formatSize(totalSize)} of files
                </p>
                {lastSaved && (
                    <p className="break-words text-ink">
                        Saved {lastSaved.name}, {formatSize(lastSaved.size)}
                    </p>
                )}
                {error && <ErrorSlip>{error}</ErrorSlip>}
            </section>
        </aside>
    );
}
