import Link from 'next/link';
import { REPO_URL } from '@/data/site';
import { cn } from '@/lib/utils';

const LINK = 'inline-block py-2 underline underline-offset-4 decoration-primary-950/40 hover:decoration-primary-950';

/** Four plain facts under the hero search. Every line is a public claim: change it before the facts change. */
export function ProofLine({ className }: { className?: string }) {
    return (
        <ul className={cn('flex flex-wrap justify-center gap-x-5 gap-y-1 text-sm text-primary-950', className)}>
            <li className="py-2">No ads</li>
            <li>
                <a href={REPO_URL} target="_blank" rel="noopener noreferrer" className={LINK}>
                    Open source, AGPL-3.0
                </a>
            </li>
            <li>
                <Link href="/tools" className={LINK}>
                    Works offline once saved
                </Link>
            </li>
            <li>
                <Link href="/how-it-works" className={LINK}>
                    AI runs on your device
                </Link>
            </li>
        </ul>
    );
}
