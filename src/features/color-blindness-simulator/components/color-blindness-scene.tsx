import { SceneTag } from '@/components/tools/start-scene';

const ROWS = [
    { name: 'Typical', colors: ['#d7261e', '#2e8b2e', '#1f5fd0', '#f2b50f'] },
    { name: 'Deuteranopia', colors: ['#8a7a00', '#7a7040', '#1f64c8', '#dcc21a'] },
    { name: 'Achromatopsia', colors: ['#5c5c5c', '#6e6e6e', '#5f5f5f', '#bcbcbc'] },
];

/** The same four colour swatches as three kinds of vision see them. */
export function ColorBlindnessScene() {
    return (
        <>
            {ROWS.map(({ name, colors }, row) => (
                <span
                    key={name}
                    style={{ top: `${5 + row * 30}%`, left: `${row * 4}%`, rotate: `${row - 1}deg` }}
                    className="theme-fixed absolute block w-[90%] bg-white p-2.5 text-[#0a1a2a] shadow-[0_8px_18px_rgb(10_40_70/0.28)]"
                >
                    <span className="flex gap-2">
                        {colors.map((color) => (
                            <i key={color} className="block h-8 flex-1 md:h-12" style={{ background: color }} />
                        ))}
                    </span>
                    <span className="mt-1.5 block text-[0.9375rem] font-semibold">{name}</span>
                </span>
            ))}
            <SceneTag className="right-0 bottom-0 rotate-3">8 types</SceneTag>
        </>
    );
}
