import type { CSSProperties } from 'react';
import { cn } from '@/lib/utils';

interface PaperPageProps {
    title?: string;
    /** The coloured bar at the foot of the page. */
    color?: string;
    className?: string;
    style?: CSSProperties;
}

/** A small printed page: a title, a few ruled lines and a bar of colour. Decoration only. */
export function PaperPage({ title, color = '#0272ad', className, style }: PaperPageProps) {
    return (
        <span
            aria-hidden="true"
            style={style}
            className={cn(
                'flex h-[11.75rem] w-[8.75rem] shrink-0 flex-col gap-2.5 bg-white p-4 text-left text-[#0a1a2a] shadow-[0_4px_12px_rgb(10_40_70/0.28)]',
                className,
            )}
        >
            <b className="min-h-6 text-[1.0625rem] leading-tight font-semibold">{title}</b>
            {['100%', '100%', '60%', '100%', '80%'].map((width, index) => (
                <i key={index} className="block h-1 bg-[#c2d0db]" style={{ width }} />
            ))}
            <u className="mt-auto block h-3 w-2/5" style={{ background: color }} />
        </span>
    );
}

/** A page torn in two, for a search or an address that leads nowhere. */
export function TornPage({ large = false, className }: { large?: boolean; className?: string }) {
    const page = large ? 'h-[18rem] w-[13rem] p-6 shadow-none' : 'h-28 w-20 gap-1.5 p-2.5 shadow-none';
    return (
        <span
            aria-hidden="true"
            className={cn('relative block', large ? 'h-[20rem] w-[17rem]' : 'h-32 w-28', className)}
        >
            <span className="absolute top-2 left-1 -rotate-7 drop-shadow-[0_8px_10px_rgb(10_40_70/0.28)]">
                <PaperPage title={large ? 'Page not found' : undefined} className={cn(page, 'torn-top')} />
            </span>
            <span className="absolute top-4 left-5 rotate-3 drop-shadow-[0_8px_10px_rgb(10_40_70/0.28)]">
                <PaperPage className={cn(page, 'torn-bottom')} />
            </span>
        </span>
    );
}
