import { SceneTag } from '@/components/tools/start-scene';

/** A tilted scan with one word found and highlighted. */
export function SearchableScene() {
    return (
        <>
            <span className="theme-fixed absolute top-[5%] left-[14%] flex h-[86%] overflow-hidden w-[14rem] rotate-4 flex-col gap-4 bg-[#e6e2d6] p-5 text-[1.0625rem] text-[#0a1a2a] shadow-[0_8px_18px_rgb(10_40_70/0.28)]">
                <b>Garden contract</b>
                <i className="block h-1 bg-[#c2d0db] w-full" />
                <i className="block h-1 bg-[#c2d0db] w-4/5" />
                <i className="block h-1 bg-[#c2d0db] w-full" />
                <span>
                    plants <mark className="bg-[#ffe08a] px-1 font-semibold text-[#0a1a2a]">roses</mark> along
                </span>
                <i className="block h-1 bg-[#c2d0db] w-full" />
                <i className="block h-1 bg-[#c2d0db] w-3/5" />
                <i className="block h-1 bg-[#c2d0db] w-full" />
            </span>
            <span className="theme-fixed absolute top-[38%] left-[37%] block size-24 rounded-full border-[6px] border-[#0a1a2a]">
                <i className="absolute top-[88%] left-[84%] block h-3 w-12 rotate-45 bg-[#0a1a2a]" />
            </span>
            <SceneTag className="right-[2%] bottom-[4%] -rotate-2">Scans you can search</SceneTag>
        </>
    );
}
