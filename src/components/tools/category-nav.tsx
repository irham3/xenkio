'use client';

import { useLenis } from 'lenis/react';
import { useEffect, useState, type MouseEvent } from 'react';
import { FolderArt } from '@/components/ui/folder-art';

interface CategoryNavProps {
    items: { id: string; name: string; count: number }[];
    hidden: boolean;
}

/** The folders beside the list. The one being read stands open. Folds into a menu where there is no room. */
export function CategoryNav({ items, hidden }: CategoryNavProps) {
    const lenis = useLenis();
    const [active, setActive] = useState(items[0].id);

    useEffect(() => {
        if (hidden) return;
        const observer = new IntersectionObserver(
            (entries) => {
                const seen = entries.find((entry) => entry.isIntersecting);
                if (seen) setActive(seen.target.id);
            },
            // A thin band under the sticky filter bar decides which section is current.
            { rootMargin: '-220px 0px -65% 0px' },
        );
        items.forEach((item) => {
            const section = document.getElementById(item.id);
            if (section) observer.observe(section);
        });
        return () => observer.disconnect();
    }, [items, hidden]);

    if (hidden) return null;

    function jump(id: string, event?: MouseEvent) {
        event?.preventDefault();
        event?.stopPropagation();
        history.replaceState(null, '', `#${id}`);
        if (lenis) lenis.scrollTo(`#${id}`);
        else document.getElementById(id)?.scrollIntoView();
    }

    return (
        <nav aria-label="Categories" className="lg:sticky lg:top-48">
            <select
                aria-label="Jump to a category"
                value={active}
                onChange={(event) => jump(event.target.value)}
                className="field min-h-12 lg:hidden"
            >
                {items.map((item) => (
                    <option key={item.id} value={item.id}>
                        {item.name} ({item.count})
                    </option>
                ))}
            </select>
            <ul className="hidden lg:block">
                {items.map((item) => (
                    <li key={item.id}>
                        <a
                            href={`#${item.id}`}
                            aria-current={active === item.id ? 'true' : undefined}
                            onClick={(event) => jump(item.id, event)}
                            className="folder-link flex min-h-12 items-center gap-3 rounded-xl px-2 text-ink hover:bg-washi-deep aria-[current]:font-semibold"
                        >
                            <FolderArt categoryId={item.id} className="h-7 w-8 shrink-0" />
                            <span className="min-w-0 flex-1">{item.name}</span>
                            <span className="text-[0.9375rem] font-normal text-gray-600 tabular-nums">
                                {item.count}
                            </span>
                        </a>
                    </li>
                ))}
            </ul>
        </nav>
    );
}
