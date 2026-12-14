import Link from 'next/link';
import { FORMAT_PAGES } from '../format-pages';

/** Links to the pages for single format pairs, leaving out the one being viewed. */
export function FormatLinks({ current }: { current?: string }) {
    return (
        <ul className="flex flex-wrap gap-x-5 gap-y-2 text-sm">
            {FORMAT_PAGES.filter((page) => page.slug !== current).map((page) => (
                <li key={page.slug}>
                    <Link href={`/tools/${page.slug}`} className="font-medium text-ink underline underline-offset-4">
                        {page.from} to {page.to}
                    </Link>
                </li>
            ))}
        </ul>
    );
}
