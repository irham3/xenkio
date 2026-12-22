import { SceneTag } from '@/components/tools/start-scene';

/** Two versions of a page, with the changed line marked on both. */
export function CompareScene() {
    return (
        <>
            <span className="theme-fixed absolute bg-white text-[#0a1a2a] shadow-[0_8px_18px_rgb(10_40_70/0.28)] top-[6%] left-[3%] flex h-[76%] overflow-hidden w-[11rem] -rotate-3 flex-col gap-3 p-4">
                <b className="text-[1.0625rem]">Version A</b>
                <i className="block h-1 bg-[#c2d0db] w-full" />
                <i className="block h-1 bg-[#c2d0db] w-4/5" />
                <i className="block h-3 w-4/5 bg-[#f3b5a5]" />
                <i className="block h-1 bg-[#c2d0db] w-full" />
                <i className="block h-1 bg-[#c2d0db] w-3/5" />
                <i className="block h-1 bg-[#c2d0db] w-full" />
            </span>
            <span className="theme-fixed absolute bg-white text-[#0a1a2a] shadow-[0_8px_18px_rgb(10_40_70/0.28)] top-[14%] left-[52%] flex h-[76%] overflow-hidden w-[11rem] rotate-3 flex-col gap-3 p-4">
                <b className="text-[1.0625rem]">Version B</b>
                <i className="block h-1 bg-[#c2d0db] w-full" />
                <i className="block h-1 bg-[#c2d0db] w-4/5" />
                <i className="block h-3 w-full bg-[#ffe08a]" />
                <i className="block h-1 bg-[#c2d0db] w-full" />
                <i className="block h-1 bg-[#c2d0db] w-3/5" />
                <i className="block h-1 bg-[#c2d0db] w-full" />
            </span>
            <SceneTag className="bottom-[3%] left-[28%]">See what changed</SceneTag>
        </>
    );
}
