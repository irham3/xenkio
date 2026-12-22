import { Wave } from '@/components/tools/start-scene';

const LAYERS = [
    { name: 'Voice', color: '#486f17', knob: '72%', top: '4%' },
    { name: 'Noise', color: '#c2d0db', knob: '6%', top: '36%' },
    { name: 'Music', color: '#0272ad', knob: '48%', top: '68%' },
];

/** The sound split in three strips, each with its own volume, with the noise turned down. */
export function AudioEraserScene() {
    return (
        <>
            {LAYERS.map(({ name, color, knob, top }) => (
                <span
                    key={name}
                    style={{ top }}
                    className="theme-fixed absolute left-0 flex h-[28%] w-full items-center gap-4 bg-white px-4 text-[#0a1a2a] shadow-[0_6px_14px_rgb(10_40_70/0.28)]"
                >
                    <b className="w-14 text-[1.0625rem] font-semibold">{name}</b>
                    <span className="relative h-full flex-1">
                        <Wave className="top-[12%] left-0 h-[76%] w-full" color={color} />
                    </span>
                    <span className="relative h-1.5 w-20 bg-[#c2d0db]">
                        <i style={{ left: knob }} className="absolute -top-2 h-5 w-3 bg-[#0a1a2a]" />
                    </span>
                </span>
            ))}
        </>
    );
}
