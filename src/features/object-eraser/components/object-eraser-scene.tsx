import { SceneTag, Snap } from '@/components/tools/start-scene';

/** Moves in on the walker and keeps him left of the second photo, which overlaps the right of the first. */
const CLOSE_UP = { transform: 'scale(2)', transformOrigin: '88% 90%' };

/** The sample photo with the walker painted over, and the same photo after erasing him with the Quick model. */
export function ObjectEraserScene() {
    return (
        <>
            <Snap src="/samples/red-shore.jpg" photoStyle={CLOSE_UP} className="top-[4%] left-[2%] w-[60%] -rotate-3">
                <svg viewBox="0 0 400 300" className="absolute inset-0 size-full" fill="none" strokeLinecap="round">
                    <path d="M128 92 L128 206" stroke="#e5484d" strokeOpacity="0.55" strokeWidth="80" />
                </svg>
            </Snap>
            <Snap
                src="/samples/red-shore-erased.webp"
                photoStyle={CLOSE_UP}
                tape="blue"
                className="right-[2%] bottom-[6%] w-[60%] rotate-2"
            />
            <SceneTag className="bottom-0 left-[6%] -rotate-2">Paint him out</SceneTag>
        </>
    );
}
