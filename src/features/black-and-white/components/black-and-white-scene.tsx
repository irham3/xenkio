import { SAMPLE_PHOTO, SceneTag, Snap } from '@/components/tools/start-scene';

const FILTER_DOTS = [
    ['Red', '#c9372c'],
    ['Yellow', '#ffd84d'],
    ['Green', '#3f7f1f'],
];

/** One print, black and white on one side of a slant, above the colour filters that change the grey. */
export function BlackAndWhiteScene() {
    return (
        <>
            <Snap
                className="top-[3%] left-[18%] w-[64%] md:left-[9%] md:w-[82%] -rotate-2"
                photoClassName="object-bottom"
            >
                <picture className="contents">
                    <img
                        src={SAMPLE_PHOTO}
                        alt=""
                        decoding="async"
                        className="absolute inset-0 size-full object-cover object-bottom grayscale"
                        style={{ clipPath: 'polygon(0 0, 62% 0, 38% 100%, 0 100%)' }}
                    />
                </picture>
            </Snap>
            <span className="theme-fixed absolute bottom-[2%] left-[14%] flex w-[72%] rotate-2 justify-between bg-white px-4 py-3 text-[0.9375rem] text-[#0a1a2a] shadow-[0_8px_18px_rgb(10_40_70/0.28)]">
                {FILTER_DOTS.map(([name, color]) => (
                    <span key={name} className="flex items-center gap-2">
                        <i className="block size-4 rounded-full" style={{ background: color }} />
                        {name}
                    </span>
                ))}
            </span>
            <SceneTag className="top-[1%] right-[2%] rotate-4">Colour filters</SceneTag>
        </>
    );
}
