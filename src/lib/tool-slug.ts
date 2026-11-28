import { TOOLS, type ToolData } from '@/data/tools';

export function toolSlug(tool: ToolData): string {
    return tool.href.replace('/tools/', '');
}

/** Tools for the given slugs, in that order; unknown slugs are skipped. */
export function toolsBySlug(slugs: string[]): ToolData[] {
    return slugs.flatMap((slug) => TOOLS.find((tool) => toolSlug(tool) === slug) ?? []);
}
