import { SceneTag } from '@/components/tools/start-scene';

/** A page with a highlight and a new text box being typed. */
export function EditScene() {
    return (
        <>
            <span className="theme-fixed absolute bg-white text-[#0a1a2a] shadow-[0_8px_18px_rgb(10_40_70/0.28)] top-[5%] left-[10%] flex h-[88%] overflow-hidden w-[13rem] -rotate-2 flex-col gap-4 p-5">
                <b className="text-[1.0625rem]">Garden contract</b>
                <i className="block h-1 bg-[#c2d0db] w-full" />
                <i className="block h-1 bg-[#c2d0db] w-4/5" />
                <i className="block h-4 w-full bg-[#ffe08a]" />
                <i className="block h-1 bg-[#c2d0db] w-full" />
                <i className="block h-1 bg-[#c2d0db] w-3/5" />
                <i className="block h-1 bg-[#c2d0db] w-full" />
                <i className="block h-1 bg-[#c2d0db] w-full" />
                <i className="block h-1 bg-[#c2d0db] w-2/5" />
            </span>
            <span className="theme-fixed absolute top-[52%] left-[38%] z-10 block border-2 border-dashed border-[#0272ad] bg-white px-3 py-2 text-[1.25rem] text-[#0a1a2a]">
                Start on Monday
                <i className="ml-0.5 inline-block h-6 w-0.5 translate-y-1 bg-[#0272ad]" />
                <i className="absolute -top-1.5 -left-1.5 size-3 bg-[#0272ad]" />
                <i className="absolute -right-1.5 -bottom-1.5 size-3 bg-[#0272ad]" />
            </span>
            <SceneTag className="right-[2%] bottom-[5%] rotate-2">Type on the page</SceneTag>
        </>
    );
}
