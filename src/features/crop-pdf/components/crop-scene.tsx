import { SceneTag } from '@/components/tools/start-scene';

/** A page with a crop frame, and the margins outside it dimmed. */
export function CropScene() {
    return (
        <>
            <span className="theme-fixed absolute bg-white text-[#0a1a2a] shadow-[0_8px_18px_rgb(10_40_70/0.28)] top-[2%] left-[20%] block h-[94%] w-[15rem] overflow-hidden">
                <span className="absolute top-[14%] left-10 flex h-[68%] w-[10rem] flex-col gap-3 border-2 border-dashed border-[#0a1a2a] p-3 shadow-[0_0_0_20rem_rgb(10_26_42/0.45)]">
                    <i className="block h-3 w-3/5 bg-[#0272ad]" />
                    <i className="block h-1 bg-[#c2d0db] w-full" />
                    <i className="block h-1 bg-[#c2d0db] w-full" />
                    <i className="block h-1 bg-[#c2d0db] w-4/5" />
                    <i className="block h-1 bg-[#c2d0db] w-full" />
                    <i className="block h-1 bg-[#c2d0db] w-3/5" />
                    {['-top-2 -left-2', '-top-2 -right-2', '-bottom-2 -left-2', '-right-2 -bottom-2'].map((corner) => (
                        <i key={corner} className={`absolute size-4 border-2 border-[#0a1a2a] bg-white ${corner}`} />
                    ))}
                </span>
            </span>
            <SceneTag className="right-[2%] bottom-[6%] rotate-3">Trim the margins</SceneTag>
        </>
    );
}
