import Link from 'next/link';
import type { MouseEvent } from 'react';
import { ToolIcon } from '@/components/icons/ki';
import type { ToolData } from '@/data/tools';
import { toolSlug } from '@/lib/tool-slug';

interface ToolLinkProps {
    tool: ToolData;
    onClick?: (event: MouseEvent) => void;
}

/** One tool as a plain row: icon, name and what it does. */
export function ToolLink({ tool, onClick }: ToolLinkProps) {
    return (
        <Link
            href={tool.href}
            onClick={onClick}
            className="flex min-h-14 items-center gap-3 rounded-xl px-3 py-2 text-left transition-colors hover:bg-washi-deep focus-visible:outline-offset-[-3px]"
        >
            <ToolIcon slug={toolSlug(tool)} categoryId={tool.categoryId} size={38} />
            <span className="min-w-0">
                <span className="block truncate font-medium text-ink">{tool.title}</span>
                <span className="block truncate text-[0.9375rem] text-gray-600">{tool.description}</span>
            </span>
        </Link>
    );
}
