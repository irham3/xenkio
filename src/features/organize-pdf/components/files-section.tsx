import { formatSize } from '@/features/merge-pdf/lib/pdf-utils';
import { pagesWord } from '../lib/pages-word';
import { OrganizeFile } from '../types';

export function FilesSection({ files, pendingLoads }: { files: OrganizeFile[]; pendingLoads: number }) {
    return (
        <section aria-labelledby="organize-files">
            <h2 id="organize-files" className="text-xl font-semibold text-ink">
                Files
            </h2>
            <ul className="divide-y divide-dashed divide-gray-300">
                {files.map((file) => (
                    <li key={file.id} className="flex min-w-0 flex-wrap items-baseline gap-x-3 py-2">
                        <span aria-hidden="true" className="font-semibold text-ink">
                            {file.label}
                        </span>
                        <span className="min-w-0 truncate text-ink" title={file.name}>
                            <span className="sr-only">{file.label}: </span>
                            {file.name}
                        </span>
                        <span className="text-gray-600 tabular-nums">
                            {pagesWord(file.pageSizes.length)}, {formatSize(file.size)}
                        </span>
                    </li>
                ))}
                {pendingLoads > 0 && <li className="py-2 text-gray-600">Reading files</li>}
            </ul>
        </section>
    );
}
