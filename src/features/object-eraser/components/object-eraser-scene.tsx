import { SceneTag, Snap } from '@/components/tools/start-scene';

/** A red brush stroke painted over the astronaut, and the brush that paints it. */
export function ObjectEraserScene() {
    return (
        <>
            <Snap className="top-[8%] left-[12%] w-[64%] md:left-[5%] md:w-[78%] -rotate-3" photoClassName="object-top">
                <svg viewBox="0 0 400 300" className="absolute inset-0 size-full" fill="none" strokeLinecap="round">
                    <path
                        d="M270 55 L140 190 M300 90 L185 215 M235 50 L145 145"
                        stroke="#e5484d"
                        strokeOpacity="0.62"
                        strokeWidth="46"
                    />
                </svg>
            </Snap>
            <span className="theme-fixed absolute top-[46%] right-[5%] block size-16 md:size-20 rounded-full border-4 border-white bg-[#e5484d]/70 shadow-[0_6px_14px_rgb(10_40_70/0.28)]" />
            <SceneTag className="bottom-[4%] left-[18%] rotate-2">Paint it out</SceneTag>
        </>
    );
}
