'use client';

import { usePathname } from 'next/navigation';
import { useEffect } from 'react';
import { TOOLS } from '@/data/tools';
import { setContext, track } from '@/lib/analytics';
import { toolSlug } from '@/lib/tool-slug';

/** The extension alone: the rest of a download name can be the visitor's own file name. */
function extensionOf(anchor: HTMLAnchorElement): string {
    const match = /\.([a-z0-9]{1,8})$/i.exec(anchor.download);
    return match ? match[1].toLowerCase() : 'none';
}

function trackDownload(anchor: HTMLAnchorElement): void {
    if (anchor.hasAttribute('download')) track('file_downloaded', { extension: extensionOf(anchor) });
}

/** Tools save results through a detached `<a download>` whose click never reaches the document. */
function useDownloadTracking() {
    useEffect(() => {
        const original = HTMLAnchorElement.prototype.click;
        HTMLAnchorElement.prototype.click = function click(this: HTMLAnchorElement) {
            if (!this.isConnected) trackDownload(this);
            original.call(this);
        };
        const onClick = (event: MouseEvent) => {
            const anchor = event.target instanceof Element ? event.target.closest('a') : null;
            if (anchor) trackDownload(anchor);
        };
        document.addEventListener('click', onClick, true);
        return () => {
            HTMLAnchorElement.prototype.click = original;
            document.removeEventListener('click', onClick, true);
        };
    }, []);
}

/** Page views for every route, plus one `tool_used` per tool visit once the visitor acts on the tool. */
export function Analytics() {
    const pathname = usePathname();
    useDownloadTracking();

    useEffect(() => {
        const tool = TOOLS.find((entry) => entry.href === pathname);
        const props = tool ? { tool: toolSlug(tool), category: tool.categoryId } : undefined;
        setContext(props);
        track('$pageview');
        if (!props) return;

        const acted = (event: Event) =>
            event.target instanceof Element &&
            Boolean(event.target.closest(event.type === 'click' ? '.tool-body button' : '.tool-body'));
        const types = ['click', 'change', 'drop'];
        const onAction = (event: Event) => {
            if (!acted(event)) return;
            track('tool_used');
            types.forEach((type) => document.removeEventListener(type, onAction, true));
        };
        types.forEach((type) => document.addEventListener(type, onAction, true));
        return () => types.forEach((type) => document.removeEventListener(type, onAction, true));
    }, [pathname]);

    return null;
}
