import { SAMPLE_PHOTO, SceneTag } from '@/components/tools/start-scene';

/** One wide picture cut into three slides that sit side by side, so it carries across a swipe. */
export function CarouselScene() {
    return (
        <>
            {[0, 1, 2].map((slide) => (
                <span
                    key={slide}
                    style={{ left: `${2 + slide * 33}%`, rotate: `${(slide - 1) * 3}deg` }}
                    className="theme-fixed absolute top-[14%] block w-[30%] bg-white p-1.5 pb-6 shadow-[0_8px_18px_rgb(10_40_70/0.28)]"
                >
                    <span
                        className="block aspect-[4/5] bg-cover"
                        style={{
                            backgroundImage: `url(${SAMPLE_PHOTO})`,
                            backgroundSize: '300% auto',
                            backgroundPosition: `${slide * 50}% 55%`,
                        }}
                    />
                    <span className="absolute inset-x-0 bottom-1 text-center text-[0.8125rem] text-[#0a1a2a]">
                        {slide + 1} of 3
                    </span>
                </span>
            ))}
            <SceneTag className="bottom-[8%] left-[26%] -rotate-2">One picture, many slides</SceneTag>
        </>
    );
}
