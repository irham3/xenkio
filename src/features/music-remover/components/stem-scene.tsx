import { Wave } from '@/components/tools/start-scene';

const STEMS = [
    { name: 'Vocals', color: '#486f17', place: 'left-0 top-[46%]' },
    { name: 'Drums', color: '#0272ad', place: 'right-0 top-[46%]' },
    { name: 'Bass', color: '#8a5a00', place: 'left-0 bottom-0' },
    { name: 'Other', color: '#0a1a2a', place: 'right-0 bottom-0' },
];

/** One song at the top, taken apart into four tracks. */
export function StemScene() {
    return (
        <>
            <Wave className="top-0 left-[8%] w-[84%]" color="#0a1a2a" />
            <span className="absolute top-[36%] left-1/2 h-[10%] w-1 bg-[#0a1a2a]" />
            {STEMS.map(({ name, color, place }) => (
                <span
                    key={name}
                    className={`theme-fixed absolute block h-[26%] w-[47%] bg-white px-3 pt-1 text-[#0a1a2a] shadow-[0_6px_14px_rgb(10_40_70/0.28)] ${place}`}
                >
                    <b className="text-[1.0625rem] font-semibold">{name}</b>
                    <Wave className="bottom-0.5 left-3 h-7 w-[85%]" color={color} />
                </span>
            ))}
        </>
    );
}
