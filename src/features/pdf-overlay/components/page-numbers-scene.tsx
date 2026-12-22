import { SceneTag } from '@/components/tools/start-scene';

/** Three fanned pages, each numbered at the foot. */
export function PageNumbersScene() {
    return (
        <>
            <span className="theme-fixed absolute bg-white text-[#0a1a2a] shadow-[0_8px_18px_rgb(10_40_70/0.28)] top-[12%] left-[4%] -rotate-8 flex h-[72%] w-[9.5rem] flex-col gap-3 p-4">
                <i className="block h-1 bg-[#c2d0db] w-full" />
                <i className="block h-1 bg-[#c2d0db] w-full" />
                <i className="block h-1 bg-[#c2d0db] w-3/5" />
                <i className="block h-1 bg-[#c2d0db] w-full" />
                <b className="mt-auto self-center text-[2rem] leading-none text-[#0272ad]">1</b>
            </span>
            <span className="theme-fixed absolute bg-white text-[#0a1a2a] shadow-[0_8px_18px_rgb(10_40_70/0.28)] top-[7%] left-[30%] flex h-[72%] w-[9.5rem] flex-col gap-3 p-4">
                <i className="block h-1 bg-[#c2d0db] w-full" />
                <i className="block h-1 bg-[#c2d0db] w-full" />
                <i className="block h-1 bg-[#c2d0db] w-3/5" />
                <i className="block h-1 bg-[#c2d0db] w-full" />
                <b className="mt-auto self-center text-[2rem] leading-none text-[#0272ad]">2</b>
            </span>
            <span className="theme-fixed absolute bg-white text-[#0a1a2a] shadow-[0_8px_18px_rgb(10_40_70/0.28)] top-[14%] left-[57%] rotate-8 flex h-[72%] w-[9.5rem] flex-col gap-3 p-4">
                <i className="block h-1 bg-[#c2d0db] w-full" />
                <i className="block h-1 bg-[#c2d0db] w-full" />
                <i className="block h-1 bg-[#c2d0db] w-3/5" />
                <i className="block h-1 bg-[#c2d0db] w-full" />
                <b className="mt-auto self-center text-[2rem] leading-none text-[#0272ad]">3</b>
            </span>
            <SceneTag className="bottom-[3%] left-[24%] -rotate-2">A number on every page</SceneTag>
        </>
    );
}
