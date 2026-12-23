import Link from 'next/link';
import { sizePagesFor, type SizePageTool } from '../size-pages';

/** Links to the pages for one size limit each, leaving out the one being viewed. */
export function SizeLinks({ tool, current }: { tool: SizePageTool; current?: string }) {
    return (
        <ul className="flex flex-wrap gap-x-5 gap-y-2">
            {sizePagesFor(tool)
                .filter((page) => page.slug !== current)
                .map((page) => (
                    <li key={page.slug}>
                        <Link
                            href={`/tools/${page.slug}`}
                            className="inline-flex min-h-6 items-center font-medium text-ink underline underline-offset-4"
                        >
                            {tool === 'pdf-compressor' ? 'PDF' : 'Image'} to {page.label}
                        </Link>
                    </li>
                ))}
        </ul>
    );
}
