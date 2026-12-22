import { SceneTag } from '@/components/tools/start-scene';

/** Pages of three shapes, each inside a sheet of one size. */
export function NormalizeScene() {
    return (
        <>
            <span className="absolute top-[10%] left-[0%] grid h-[12rem] w-[8.5rem] place-items-center border-2 border-dashed border-[#0272ad]">
                <span className="theme-fixed flex h-[11rem] w-[5.5rem] flex-col gap-2 bg-white p-3 shadow-[0_8px_18px_rgb(10_40_70/0.28)]">
                    <i className="block h-1 bg-[#c2d0db] w-full" />
                    <i className="block h-1 bg-[#c2d0db] w-full" />
                    <i className="block h-1 bg-[#c2d0db] w-3/5" />
                </span>
            </span>
            <span className="absolute top-[16%] left-[34%] grid h-[12rem] w-[8.5rem] place-items-center border-2 border-dashed border-[#0272ad]">
                <span className="theme-fixed flex h-[5.5rem] w-[7.75rem] flex-col gap-2 bg-white p-3 shadow-[0_8px_18px_rgb(10_40_70/0.28)]">
                    <i className="block h-1 bg-[#c2d0db] w-full" />
                    <i className="block h-1 bg-[#c2d0db] w-full" />
                    <i className="block h-1 bg-[#c2d0db] w-3/5" />
                </span>
            </span>
            <span className="absolute top-[10%] left-[68%] grid h-[12rem] w-[8.5rem] place-items-center border-2 border-dashed border-[#0272ad]">
                <span className="theme-fixed flex h-[11rem] w-[7.75rem] flex-col gap-2 bg-white p-3 shadow-[0_8px_18px_rgb(10_40_70/0.28)]">
                    <i className="block h-1 bg-[#c2d0db] w-full" />
                    <i className="block h-1 bg-[#c2d0db] w-full" />
                    <i className="block h-1 bg-[#c2d0db] w-3/5" />
                </span>
            </span>
            <SceneTag className="bottom-[5%] left-[28%] -rotate-2">One page size</SceneTag>
        </>
    );
}
