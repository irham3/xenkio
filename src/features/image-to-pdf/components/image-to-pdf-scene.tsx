import { SAMPLE_PHOTO, SceneTag, Snap } from '@/components/tools/start-scene';

/** Two photos, and one of them already set on a PDF page. */
export function ImageToPdfScene() {
    return (
        <>
            <Snap className="top-[6%] left-[1%] w-[44%] -rotate-7" />
            <Snap className="bottom-[10%] left-[6%] w-[42%] rotate-4" photoClassName="object-left" tape="blue" />
            <span className="theme-fixed absolute bg-white text-[#0a1a2a] shadow-[0_8px_18px_rgb(10_40_70/0.28)] top-[9%] right-[4%] flex h-[90%] overflow-hidden w-[11rem] rotate-2 flex-col gap-2 p-3">
                <b className="text-[1.25rem]">.pdf</b>
                <picture className="contents">
                    <img src={SAMPLE_PHOTO} alt="" className="aspect-[4/3] w-full object-cover" decoding="async" />
                </picture>
                <picture className="contents">
                    <img
                        src={SAMPLE_PHOTO}
                        alt=""
                        className="aspect-[4/3] w-full object-cover object-left"
                        decoding="async"
                    />
                </picture>
                <u className="mt-auto block h-3 w-2/5 bg-[#b23a1e]" />
            </span>
            <SceneTag className="right-[2%] bottom-[3%] -rotate-2">Photos into one PDF</SceneTag>
        </>
    );
}
