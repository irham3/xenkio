import Link from 'next/link';
import { ToolIcon } from '@/components/icons/ki';

interface ToolLinkProps {
    tool: { title: string; description: string; href: string; categoryId: string };
    /** One more fact, such as what it has to download. */
    note?: string;
}

/** One tool as a plain row: icon, name and what it does. */
export function ToolLink({ tool, note }: ToolLinkProps) {
    return (
        <Link
            href={tool.href}
            className="flex min-h-14 items-center gap-3 rounded-xl px-3 py-2 text-left transition-colors hover:bg-washi-deep focus-visible:outline-offset-[-3px]"
        >
            <ToolIcon slug={tool.href.replace('/tools/', '')} categoryId={tool.categoryId} size={38} />
            <span className="min-w-0">
                <span className="block truncate font-medium text-ink">{tool.title}</span>
                <span className="block truncate text-[0.9375rem] text-gray-600">{tool.description}</span>
                {note && <span className="block text-[0.9375rem] font-medium text-brand">{note}</span>}
            </span>
        </Link>
    );
}
