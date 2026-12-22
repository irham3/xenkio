import { ArrowLeft, ArrowRight } from '@phosphor-icons/react/dist/ssr';
import { SAMPLE_PHOTO, SceneTag } from '@/components/tools/start-scene';

/** A square photo inside a wider dashed frame, with arrows showing the room to be drawn on each side. */
export function ExtendPhotoScene() {
    return (
        <>
            <span className="theme-fixed absolute top-[14%] left-0 flex h-[62%] w-full items-center justify-between border-[3px] border-dashed border-[#0272ad] bg-[#e3f2fb] px-3">
                <ArrowLeft aria-hidden="true" weight="bold" className="size-9 text-[#0272ad]" />
                <ArrowRight aria-hidden="true" weight="bold" className="size-9 text-[#0272ad]" />
            </span>
            <span className="theme-fixed absolute top-[9%] left-[28%] block w-[44%] md:left-[23%] md:w-[54%] -rotate-2 bg-white p-2 shadow-[0_8px_18px_rgb(10_40_70/0.28)]">
                <picture className="contents">
                    <img
                        src={SAMPLE_PHOTO}
                        alt=""
                        decoding="async"
                        className="block aspect-square w-full object-cover"
                    />
                </picture>
            </span>
            <SceneTag className="bottom-[3%] left-[24%] rotate-2">New shape, new edges</SceneTag>
        </>
    );
}
