import { ArrowRight } from '@phosphor-icons/react/dist/ssr';
import { SAMPLE_CUTOUT, SceneTag, Snap } from '@/components/tools/start-scene';

/** The astronaut picked out of the photo and set down further left, leaving a dashed outline behind. */
export function MoveObjectScene() {
    return (
        <>
            <Snap
                className="top-[7%] left-[18%] w-[64%] md:left-[9%] md:w-[82%] -rotate-2"
                tape="blue"
                photoClassName="object-top"
            >
                {/* The sky behind the astronaut is black, so a black patch reads as the gap filled in. */}
                <i className="absolute top-0 left-[28%] block h-[76%] w-[50%] bg-black" />
                <i className="absolute top-[5%] left-[46%] block h-[62%] w-[32%] border-2 border-dashed border-white" />
                <picture className="contents">
                    <img
                        src={SAMPLE_CUTOUT}
                        alt=""
                        decoding="async"
                        className="absolute top-[4%] -left-[24%] size-full object-cover object-top"
                    />
                </picture>
                <ArrowRight
                    aria-hidden="true"
                    weight="bold"
                    className="absolute top-[14%] left-[49%] size-10 -scale-x-100 text-[#ffe08a]"
                />
            </Snap>
            <SceneTag className="bottom-[2%] left-[4%] rotate-3">Drag it, the gap fills in</SceneTag>
        </>
    );
}
