import { cn } from '@/lib/utils';

// The Ki vessel: the four boxes of 器 (ki, "tool / vessel") holding the x of Xenkio.
export function XenkioLogo({ className }: { className?: string }) {
    return (
        <svg
            viewBox="0 0 256 256"
            fill="currentColor"
            xmlns="http://www.w3.org/2000/svg"
            aria-hidden="true"
            className={cn('w-full h-full', className)}
        >
            <path d="M12 40A28 28 0 0 1 40 12H120V56L56 120H12Z" />
            <path d="M244 40A28 28 0 0 0 216 12H136V56L200 120H244Z" />
            <path d="M12 216A28 28 0 0 0 40 244H120V200L56 136H12Z" />
            <path d="M244 216A28 28 0 0 1 216 244H136V200L200 136H244Z" />
            <rect x="87.13" y="114" width="81.74" height="28" rx="14" transform="rotate(45 128 128)" />
            <rect x="87.13" y="114" width="81.74" height="28" rx="14" transform="rotate(-45 128 128)" />
        </svg>
    );
}
