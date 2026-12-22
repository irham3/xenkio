import { SceneTag } from '@/components/tools/start-scene';

/** A page with a rubber stamp pressed on it. */
export function StampScene() {
    return (
        <>
            <span className="theme-fixed absolute bg-white text-[#0a1a2a] shadow-[0_8px_18px_rgb(10_40_70/0.28)] top-[4%] left-[10%] flex h-[88%] overflow-hidden w-[13rem] -rotate-3 flex-col gap-4 p-5">
                <b className="text-[1.0625rem]">Invoice 1042</b>
                <i className="block h-1 bg-[#c2d0db] w-full" />
                <i className="block h-1 bg-[#c2d0db] w-4/5" />
                <i className="block h-1 bg-[#c2d0db] w-full" />
                <i className="block h-1 bg-[#c2d0db] w-3/5" />
                <i className="block h-1 bg-[#c2d0db] w-full" />
                <i className="block h-1 bg-[#c2d0db] w-full" />
            </span>
            <span className="theme-fixed absolute top-[42%] left-[36%] z-10 block -rotate-14 border-4 border-double border-[#a3301a] bg-white/80 px-5 py-2 text-[2.25rem] font-bold text-[#a3301a]">
                Approved
            </span>
            <SceneTag className="right-[3%] bottom-[5%] rotate-2">Stamps and dates</SceneTag>
        </>
    );
}
