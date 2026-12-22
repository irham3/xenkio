import { SceneTag } from '@/components/tools/start-scene';

/** One page cut in two along a dashed line. */
export function SplitScene() {
    return (
        <>
            <span className="theme-fixed absolute bg-white text-[#0a1a2a] shadow-[0_8px_18px_rgb(10_40_70/0.28)] top-[10%] left-[18%] -rotate-4 flex h-[72%] overflow-hidden w-[5.5rem] flex-col gap-3 py-5 items-end pl-4">
                <i className="block h-3 w-full bg-[#0272ad]" />
                <i className="block h-1 bg-[#c2d0db] w-full" />
                <i className="block h-1 bg-[#c2d0db] w-full" />
                <i className="block h-1 bg-[#c2d0db] w-full" />
                <i className="block h-1 bg-[#c2d0db] w-full" />
                <i className="block h-1 bg-[#c2d0db] w-full" />
            </span>
            <span className="theme-fixed absolute bg-white text-[#0a1a2a] shadow-[0_8px_18px_rgb(10_40_70/0.28)] top-[16%] left-[60%] rotate-5 flex h-[72%] overflow-hidden w-[5.5rem] flex-col gap-3 py-5 items-start pr-4">
                <i className="block h-3 w-full bg-[#0272ad]" />
                <i className="block h-1 bg-[#c2d0db] w-full" />
                <i className="block h-1 bg-[#c2d0db] w-full" />
                <i className="block h-1 bg-[#c2d0db] w-full" />
                <i className="block h-1 bg-[#c2d0db] w-full" />
                <i className="block h-1 bg-[#c2d0db] w-full" />
            </span>
            <span className="absolute top-[4%] left-[49.5%] h-[82%] border-l-4 border-dashed border-[#0a1a2a] dark:border-white" />
            <SceneTag className="bottom-[2%] left-[6%] -rotate-2">One file, cut into parts</SceneTag>
        </>
    );
}
