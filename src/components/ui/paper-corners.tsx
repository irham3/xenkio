import { cn } from '@/lib/utils';

const CORNERS = [
    '-top-1.5 -left-1.5 [clip-path:polygon(0_0,100%_0,0_100%)]',
    '-top-1.5 -right-1.5 [clip-path:polygon(0_0,100%_0,100%_100%)]',
    '-bottom-1.5 -left-1.5 [clip-path:polygon(0_0,0_100%,100%_100%)]',
    '-bottom-1.5 -right-1.5 [clip-path:polygon(100%_0,100%_100%,0_100%)]',
];

export function PaperCorners() {
    return CORNERS.map((corner) => (
        <span key={corner} aria-hidden="true" className={cn('absolute size-8 bg-[#0272ad]', corner)} />
    ));
}
