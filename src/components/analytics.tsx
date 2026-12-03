'use client';

import { usePathname } from 'next/navigation';
import { useEffect } from 'react';
import { TOOLS } from '@/data/tools';
import { track } from '@/lib/analytics';
import { toolSlug } from '@/lib/tool-slug';

/** Page views for every route, plus one `tool_used` per tool visit once the visitor acts on the tool. */
export function Analytics() {
    const pathname = usePathname();

    useEffect(() => {
        const tool = TOOLS.find((entry) => entry.href === pathname);
        const props = tool ? { tool: toolSlug(tool), category: tool.categoryId } : undefined;
        track('$pageview', props);
        if (!props) return;

        const acted = (event: Event) =>
            event.target instanceof Element &&
            Boolean(event.target.closest(event.type === 'click' ? '.tool-body button' : '.tool-body'));
        const types = ['click', 'change', 'drop'];
        const onAction = (event: Event) => {
            if (!acted(event)) return;
            track('tool_used', props);
            types.forEach((type) => document.removeEventListener(type, onAction, true));
        };
        types.forEach((type) => document.addEventListener(type, onAction, true));
        return () => types.forEach((type) => document.removeEventListener(type, onAction, true));
    }, [pathname]);

    return null;
}
