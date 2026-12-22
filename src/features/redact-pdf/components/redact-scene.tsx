import { SceneTag } from '@/components/tools/start-scene';

/** A page with black boxes where words were cut out. */
export function RedactScene() {
    return (
        <>
            <span className="theme-fixed absolute bg-white text-[#0a1a2a] shadow-[0_8px_18px_rgb(10_40_70/0.28)] top-[3%] left-[18%] flex h-[92%] overflow-hidden w-[15rem] -rotate-2 flex-col gap-2.5 p-5 text-[1.0625rem]">
                <b>Garden contract</b>
                <i className="block h-1 bg-[#c2d0db] w-full" />
                <span className="flex items-center gap-2">
                    Client <i className="block h-5 flex-1 bg-black" />
                </span>
                <i className="block h-1 bg-[#c2d0db] w-full" />
                <i className="block h-1 bg-[#c2d0db] w-4/5" />
                <span className="flex items-center gap-2">
                    Contact <i className="block h-5 w-28 bg-black" />
                </span>
                <i className="block h-1 bg-[#c2d0db] w-3/5" />
                <i className="block h-5 w-3/4 bg-black" />
                <i className="block h-1 bg-[#c2d0db] w-full" />
                <i className="block h-1 bg-[#c2d0db] w-4/5" />
            </span>
            <SceneTag className="right-[2%] bottom-[5%] rotate-3">Cut out, not covered</SceneTag>
        </>
    );
}
