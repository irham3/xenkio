import { Plus } from '@phosphor-icons/react/dist/ssr';
import { SAMPLE_CUTOUT, Snap } from '@/components/tools/start-scene';

/** A cut-out person plus a second place, giving one photo with the person in it. */
export function PhotoCompositorScene() {
    return (
        <>
            <Snap
                src={SAMPLE_CUTOUT}
                className="top-[3%] left-0 w-[40%] -rotate-5"
                tape="blue"
                photoClassName="bg-[#ffe08a] object-cover object-top"
                caption="Person"
            />
            <Snap
                src="/samples/earth.webp"
                className="top-[6%] right-0 w-[40%] rotate-4"
                tape="blue"
                photoClassName="object-bottom"
                caption="Place"
            />
            <Plus aria-hidden="true" weight="bold" className="absolute top-[18%] left-[46%] size-9 text-ink" />
            <Snap
                src="/samples/earth.webp"
                className="bottom-0 left-[22%] w-[56%] -rotate-1"
                photoClassName="object-bottom"
                caption="Together"
            >
                <picture className="contents">
                    <img
                        src={SAMPLE_CUTOUT}
                        alt=""
                        decoding="async"
                        className="absolute -bottom-[18%] -left-[14%] size-full object-cover object-top"
                    />
                </picture>
            </Snap>
        </>
    );
}
