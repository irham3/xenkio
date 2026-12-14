'use client';

import { usePathname } from 'next/navigation';
import { useEffect, useEffectEvent } from 'react';
import { takeHandoff } from '@/lib/file-handoff';

/** For tools you type into: the text of a file chosen on the homepage. */
export function useHandedText(onText: (text: string) => void, ready = true): void {
    const pathname = usePathname();
    const receive = useEffectEvent(onText);

    useEffect(() => {
        if (!ready) return;
        void takeHandoff(pathname)
            ?.text()
            .then((text) => receive(text));
    }, [pathname, ready]);
}
