import { SceneTag } from '@/components/tools/start-scene';

const GLYPHS = ['A', 'B', 'Ç', 'D', 'e', '&', 'Ж', 'g', 'H', 'ß', 'k', 'Ω', 'n', '@', 'ø', 'r', 's', '¥', 't', 'Я'];
const KEPT = new Set(['A', 'B', 'D', 'e', 'g', 'H', 'k', 'n', 'r', 's', 't']);

/** A sheet of glyphs where only the ones to keep stay dark. */
export function FontSubsetterScene() {
    return (
        <>
            <span className="theme-fixed absolute top-[2%] left-[4%] grid h-[76%] w-[92%] -rotate-2 grid-cols-5 place-items-center bg-white p-3 text-[1.75rem] font-semibold shadow-[0_8px_18px_rgb(10_40_70/0.28)]">
                {GLYPHS.map((glyph) => (
                    <span
                        key={glyph}
                        className={KEPT.has(glyph) ? 'text-[#0a1a2a]' : 'text-[#b4c2cd] line-through decoration-2'}
                    >
                        {glyph}
                    </span>
                ))}
            </span>
            <SceneTag className="right-0 bottom-0 rotate-3">Keep only what you use</SceneTag>
        </>
    );
}
