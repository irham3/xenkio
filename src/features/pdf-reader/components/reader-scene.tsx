import { HandSwipeLeft } from '@phosphor-icons/react/dist/ssr';
import { SceneTag } from '@/components/tools/start-scene';

/** An open book of two pages, turned with a hand. */
export function ReaderScene() {
    return (
        <>
            <span className="theme-fixed absolute bg-white text-[#0a1a2a] shadow-[0_8px_18px_rgb(10_40_70/0.28)] top-[6%] left-[8%] -rotate-2 flex h-[76%] overflow-hidden w-[10.5rem] flex-col gap-3 p-4">
                <b className="text-[1.0625rem]">Chapter 2</b>
                <i className="block h-1 bg-[#c2d0db] w-full" />
                <i className="block h-1 bg-[#c2d0db] w-full" />
                <i className="block h-1 bg-[#c2d0db] w-4/5" />
                <i className="block h-1 bg-[#c2d0db] w-full" />
                <i className="block h-1 bg-[#c2d0db] w-3/5" />
                <span className="mt-auto self-center text-[0.9375rem]">4</span>
            </span>
            <span className="theme-fixed absolute bg-white text-[#0a1a2a] shadow-[0_8px_18px_rgb(10_40_70/0.28)] top-[6%] left-[50%] rotate-2 flex h-[76%] overflow-hidden w-[10.5rem] flex-col gap-3 p-4">
                <i className="block h-12 w-full bg-[#9fd4f2]" />
                <i className="block h-1 bg-[#c2d0db] w-full" />
                <i className="block h-1 bg-[#c2d0db] w-full" />
                <i className="block h-1 bg-[#c2d0db] w-4/5" />
                <i className="block h-1 bg-[#c2d0db] w-full" />
                <i className="block h-1 bg-[#c2d0db] w-3/5" />
                <span className="mt-auto self-center text-[0.9375rem]">5</span>
            </span>
            <span className="theme-fixed absolute top-[52%] right-[2%] z-10 grid size-20 -rotate-12 place-items-center rounded-full bg-[#ffe08a] text-[#0a1a2a] shadow-[0_6px_14px_rgb(10_40_70/0.28)]">
                <HandSwipeLeft className="size-11" weight="bold" />
            </span>
            <SceneTag className="bottom-[2%] left-[16%] -rotate-2">Read and turn pages</SceneTag>
        </>
    );
}
