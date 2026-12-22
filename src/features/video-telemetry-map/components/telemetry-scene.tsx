import { SceneTag, Snap } from '@/components/tools/start-scene';

/** A map with the route flown on it, and the video that route was read from. */
export function TelemetryScene() {
    return (
        <>
            <span className="theme-fixed absolute top-[4%] right-0 block h-[84%] w-[82%] rotate-2 bg-white p-2.5 shadow-[0_8px_18px_rgb(10_40_70/0.28)]">
                <svg viewBox="0 0 300 230" preserveAspectRatio="none" className="size-full">
                    <rect width="300" height="230" fill="#e4efdc" />
                    <path d="M0 160 C60 130 110 200 180 175 S270 120 300 135 V230 H0Z" fill="#bcdcef" />
                    <path d="M20 0 L120 230 M0 70 L300 40 M210 0 L250 230" stroke="#fff" strokeWidth="6" fill="none" />
                    <path
                        d="M70 190 C50 120 110 60 160 90 S210 150 250 60"
                        stroke="#0272ad"
                        strokeWidth="6"
                        strokeDasharray="12 7"
                        fill="none"
                    />
                    <circle cx="250" cy="60" r="11" fill="#c43c14" stroke="#fff" strokeWidth="4" />
                </svg>
            </span>
            <Snap className="bottom-0 left-0 w-[42%] -rotate-4" tape="blue" />
            <SceneTag className="right-[4%] bottom-[4%] rotate-3">Route from GPS</SceneTag>
        </>
    );
}
