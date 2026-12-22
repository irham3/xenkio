'use client';

import { ToolReadiness } from '@/components/tools/tool-readiness';
import { downloadsOf, idsOf } from '@/lib/downloads/by-tool';
import { useDownloads } from '@/lib/downloads/use-downloads';

/** What one tool still has to download, written on its tag. */
export function TagSize({ slug }: { slug: string }) {
    const tool = downloadsOf(slug);
    const { items } = useDownloads(tool ? idsOf(tool) : []);
    return tool && <ToolReadiness tool={tool} items={items} />;
}
