'use client';

import { useLenis } from 'lenis/react';
import { motion } from 'motion/react';
import { useEffect, useState } from 'react';

interface Item {
    id: string;
    name: string;
    color: string;
}

/** Sticky category switcher that follows the section you are reading. */
export function CategoryNav({ items }: { items: Item[] }) {
    const lenis = useLenis();
    const [active, setActive] = useState(items[0]?.id);

    useEffect(() => {
        const observer = new IntersectionObserver(
            (entries) => {
                const seen = entries.find((entry) => entry.isIntersecting);
                if (seen) setActive(seen.target.id);
            },
            // A thin band under the sticky bar decides which section is current.
            { rootMargin: '-200px 0px -65% 0px' },
        );
        items.forEach((item) => {
            const section = document.getElementById(item.id);
            if (section) observer.observe(section);
        });
        return () => observer.disconnect();
    }, [items]);

    useEffect(() => {
        document.querySelector(`[data-category="${active}"]`)?.scrollIntoView({ inline: 'center', block: 'nearest' });
    }, [active]);

    return (
        <nav aria-label="Categories" className="sticky top-24 z-30 -mx-4 px-4 sm:mx-0 sm:px-0">
            <ul
                data-lenis-prevent-horizontal
                className="no-scrollbar flex gap-1 overflow-x-auto rounded-full bg-surface p-1.5 shadow-lift lg:justify-between"
            >
                {items.map((item) => (
                    <li key={item.id} data-category={item.id} className="shrink-0">
                        <a
                            href={`#${item.id}`}
                            aria-current={active === item.id ? 'true' : undefined}
                            onClick={(event) => {
                                if (!lenis) return;
                                event.preventDefault();
                                event.stopPropagation();
                                history.replaceState(null, '', `#${item.id}`);
                                lenis.scrollTo(`#${item.id}`);
                            }}
                            className="relative flex h-11 items-center gap-2 rounded-full px-3 lg:max-xl:px-2.5 text-sm font-medium text-ink aria-[current]:text-white"
                        >
                            {active === item.id && (
                                <motion.span
                                    layoutId="category-pill"
                                    className="absolute inset-0 rounded-full bg-solid"
                                    transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                                />
                            )}
                            <span
                                aria-hidden="true"
                                className="relative size-2.5 rounded-xs lg:max-xl:hidden"
                                style={{ backgroundColor: item.color }}
                            />
                            <span className="relative whitespace-nowrap">{item.name}</span>
                        </a>
                    </li>
                ))}
            </ul>
        </nav>
    );
}
