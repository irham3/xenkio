import { SAMPLE_CUTOUT, Snap } from '@/components/tools/start-scene';

/** A photo, and its depth map: near things pale, far things dark. */
export function DepthPhotoScene() {
    return (
        <>
            <Snap className="top-[3%] left-[1%] w-[60%] -rotate-4" photoClassName="object-top" caption="Photo" />
            <Snap
                src={SAMPLE_CUTOUT}
                tape="blue"
                className="right-[1%] bottom-[2%] w-[60%] rotate-3"
                photoClassName="invisible"
                caption="Depth"
            >
                {/* Far to near behind the subject: black sky above, the planet coming closer below. */}
                <i className="absolute inset-0 bg-[linear-gradient(#000_55%,#3a3a3a_70%,#8a8a8a)]" />
                <picture className="contents">
                    <img
                        src={SAMPLE_CUTOUT}
                        alt=""
                        decoding="async"
                        className="absolute inset-0 size-full object-cover object-top brightness-0 invert-[0.92]"
                    />
                </picture>
            </Snap>
        </>
    );
}
