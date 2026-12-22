import { SAMPLE_CUTOUT, Snap } from '@/components/tools/start-scene';

/** A photo, and its subject lifted onto plain yellow paper. */
export function CutoutScene() {
    return (
        <>
            <Snap className="top-[4%] left-[1%] w-[58%] -rotate-4" caption="Before" tape="blue" />
            <Snap
                src={SAMPLE_CUTOUT}
                className="right-[2%] bottom-[3%] w-[58%] rotate-3"
                caption="After"
                photoClassName="bg-[#ffe08a] object-contain p-2"
            />
        </>
    );
}
