import { LockSimple } from '@phosphor-icons/react/dist/ssr';
import { Snap } from '@/components/tools/start-scene';

/** A large print and its dashed smaller size, with width and height measured in pixels. */
export function ImageResizerScene() {
    return (
        <>
            <Snap
                className="top-[2%] left-[18%] w-[66%] md:left-[14%] md:w-[82%]"
                tape={false}
                photoClassName="object-top opacity-45"
            />
            <span className="theme-fixed absolute bottom-[14%] left-[14%] block w-[52%]">
                <Snap className="!static" tape="blue" photoClassName="object-top" />
            </span>
            <span className="absolute bottom-[5%] left-[14%] flex w-[52%] items-center gap-2 text-ink">
                <i className="h-4 flex-1 border-b-2 border-l-2 border-current pb-0" />
                <b className="text-[0.9375rem]">Width</b>
                <i className="h-4 flex-1 border-r-2 border-b-2 border-current" />
            </span>
            <span className="absolute bottom-[14%] left-[1%] flex h-[46%] flex-col items-center gap-2 text-ink">
                <i className="w-4 flex-1 border-t-2 border-l-2 border-current" />
                <b className="-rotate-90 py-3 text-[0.9375rem]">Height</b>
                <i className="w-4 flex-1 border-b-2 border-l-2 border-current" />
            </span>
            <span className="theme-fixed absolute right-[2%] bottom-[10%] flex items-center gap-2 bg-[#0a1a2a] px-4 py-2 font-semibold text-white">
                <LockSimple aria-hidden="true" weight="fill" className="size-5" />
                Same shape
            </span>
        </>
    );
}
