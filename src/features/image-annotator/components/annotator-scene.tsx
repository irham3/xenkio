import { SceneTag, Snap } from '@/components/tools/start-scene';

/** A print marked up by hand: an arrow, a box round the helmet and a note. */
export function AnnotatorScene() {
    return (
        <>
            <Snap
                className="top-[7%] left-[16%] w-[66%] md:left-[5%] md:w-[90%] -rotate-2"
                tape="blue"
                photoClassName="object-top"
            >
                <svg viewBox="0 0 400 300" className="absolute inset-0 size-full" fill="none" stroke="#ffd84d">
                    <rect x="236" y="36" width="70" height="78" strokeWidth="6" />
                    <path d="M108 100 C150 62 180 60 222 68 M200 48 L224 68 L196 82" strokeWidth="6" />
                    <path d="M120 260 q20 -14 40 0 t40 0 t40 0" stroke="#e5484d" strokeWidth="6" />
                </svg>
                <span className="absolute top-[34%] left-[8%] bg-white px-2 py-1 text-[1rem] font-semibold text-[#0a1a2a]">
                    Helmet
                </span>
            </Snap>
            <SceneTag className="right-[5%] bottom-[5%] rotate-3">Arrows, boxes and text</SceneTag>
        </>
    );
}
