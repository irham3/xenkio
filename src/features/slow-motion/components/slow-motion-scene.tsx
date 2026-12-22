import { SAMPLE_PHOTO, SceneTag } from '@/components/tools/start-scene';

const FRAMES = [
    { left: '0%', top: '8%', made: false },
    { left: '19%', top: '18%', made: true },
    { left: '38%', top: '28%', made: true },
    { left: '57%', top: '38%', made: false },
];

/** Two filmed frames, and the new frames drawn in between them. */
export function SlowMotionScene() {
    return (
        <>
            {FRAMES.map(({ left, top, made }, index) => (
                <span
                    key={left}
                    style={{ left, top }}
                    className={
                        made
                            ? 'absolute block aspect-[4/3] w-[43%] border-[3px] border-dashed border-[#0a1a2a] bg-white p-1.5'
                            : 'absolute block aspect-[4/3] w-[43%] bg-white p-1.5 shadow-[0_8px_18px_rgb(10_40_70/0.28)]'
                    }
                >
                    <picture className="contents">
                        <img
                            src={SAMPLE_PHOTO}
                            alt=""
                            decoding="async"
                            className="size-full object-cover"
                            style={{ scale: 1, objectPosition: `${40 + index * 8}% center`, opacity: made ? 0.9 : 1 }}
                        />
                    </picture>
                </span>
            ))}
            <SceneTag className="bottom-[4%] left-[8%] -rotate-3">New frames in between</SceneTag>
        </>
    );
}
