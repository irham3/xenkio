import Link from 'next/link';
import { ToolLink } from '@/components/shared/tool-link';
import { getCategoryById } from '@/data/categories';
import { getTool, relatedTools } from '@/data/tools';

/** Four tools that go with this one, and the way to the rest of its folder. */
export function RelatedTools({ slug }: { slug: string }) {
    const tool = getTool(slug);
    const category = getCategoryById(tool.categoryId);

    return (
        <nav aria-labelledby="related-tools" className="mx-auto w-full max-w-[74rem] px-4 pt-14 sm:px-8 print:hidden">
            <div className="flex flex-wrap items-center justify-between gap-x-6">
                <h2 id="related-tools" className="text-2xl font-semibold tracking-tight text-ink">
                    Related tools
                </h2>
                {category && (
                    <Link href={`/tools#${category.id}`} className="link-action">
                        All in {category.name}
                    </Link>
                )}
            </div>
            <ul className="-mx-3 mt-2 grid grid-cols-1 gap-x-3 gap-y-1 sm:grid-cols-2">
                {relatedTools(tool, 4).map((entry) => (
                    <li key={entry.slug}>
                        <ToolLink tool={entry} />
                    </li>
                ))}
            </ul>
        </nav>
    );
}
