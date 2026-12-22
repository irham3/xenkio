import { SceneTag } from '@/components/tools/start-scene';

/** A page with a large word laid across it. */
export function WatermarkScene() {
    return (
        <>
            <span className="theme-fixed absolute bg-white text-[#0a1a2a] shadow-[0_8px_18px_rgb(10_40_70/0.28)] top-[4%] left-[24%] flex h-[90%] w-[13rem] -rotate-3 flex-col gap-4 overflow-hidden p-5">
                <b className="text-[1.0625rem]">Garden contract</b>
                <i className="block h-1 bg-[#c2d0db] w-full" />
                <i className="block h-1 bg-[#c2d0db] w-full" />
                <i className="block h-1 bg-[#c2d0db] w-4/5" />
                <i className="block h-1 bg-[#c2d0db] w-full" />
                <i className="block h-1 bg-[#c2d0db] w-3/5" />
                <i className="block h-1 bg-[#c2d0db] w-full" />
                <i className="block h-1 bg-[#c2d0db] w-4/5" />
                <b className="absolute top-[46%] left-1/2 -translate-x-1/2 -rotate-35 text-[3.5rem] font-bold text-[#0272ad]/45">
                    Draft
                </b>
            </span>
            <SceneTag className="right-[3%] bottom-[5%] rotate-3">Text or an image on top</SceneTag>
        </>
    );
}
