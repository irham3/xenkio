import { SAMPLE_PHOTO, SceneTag, Snap } from '@/components/tools/start-scene';

/** A soft, shaky print with a loupe over it where the picture is sharp again. */
export function PhotoFixScene() {
    return (
        <>
            <Snap
                className="top-[6%] left-[8%] w-[64%] md:left-[3%] md:w-[82%] -rotate-3"
                photoClassName="object-top blur-[3px]"
            />
            <span
                className="theme-fixed absolute top-[9%] right-[3%] block size-36 md:size-44 rounded-full border-[6px] border-[#0a1a2a] bg-black bg-no-repeat shadow-[0_8px_18px_rgb(10_40_70/0.35)]"
                style={{
                    backgroundImage: `url(${SAMPLE_PHOTO})`,
                    backgroundSize: '300%',
                    backgroundPosition: '74% 22%',
                }}
            />
            <span className="absolute top-[57%] right-[3%] block h-4 w-20 rotate-45 rounded-full bg-[#0a1a2a]" />
            <SceneTag className="bottom-[5%] left-[8%] rotate-2">Less blur, less grain</SceneTag>
        </>
    );
}
