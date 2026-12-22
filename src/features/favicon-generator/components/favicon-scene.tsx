import { X } from '@phosphor-icons/react/dist/ssr';
import { SAMPLE_PHOTO } from '@/components/tools/start-scene';

const SIZES = [
    ['size-28', '192 px'],
    ['size-16', '48 px'],
    ['size-9', '32 px'],
    ['size-5', '16 px'],
];

function Icon({ className }: { className: string }) {
    return (
        <i
            className={`block shrink-0 rounded-[22%] bg-black bg-no-repeat ${className}`}
            style={{ backgroundImage: `url(${SAMPLE_PHOTO})`, backgroundSize: '210%', backgroundPosition: '62% 14%' }}
        />
    );
}

/** One picture as a browser tab icon, and as the set of icon sizes. */
export function FaviconScene() {
    return (
        <>
            <span className="theme-fixed absolute top-[9%] left-[3%] flex w-[86%] -rotate-2 items-end bg-[#0a1a2a] px-3 pt-3">
                <span className="flex w-[70%] items-center gap-2 rounded-t-lg bg-white px-3 py-2.5 text-[0.9375rem] text-[#0a1a2a]">
                    <Icon className="size-5" />
                    My site
                    <X aria-hidden="true" weight="bold" className="ml-auto size-3.5" />
                </span>
            </span>
            <span className="theme-fixed absolute right-[2%] bottom-[9%] left-[5%] flex rotate-1 items-end justify-between bg-white px-5 py-4 text-[#0a1a2a] shadow-[0_8px_18px_rgb(10_40_70/0.28)]">
                {SIZES.map(([className, label]) => (
                    <span key={label} className="flex flex-col items-center gap-2 text-[0.8125rem]">
                        <Icon className={className} />
                        {label}
                    </span>
                ))}
            </span>
        </>
    );
}
