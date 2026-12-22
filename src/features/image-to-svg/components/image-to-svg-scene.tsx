import { SceneTag } from '@/components/tools/start-scene';

const BLOCKS = ['0011100', '0111110', '1111111', '1111111', '1111111', '0111110', '0011100'];

/** A round shape in pixels, and the same shape as a smooth path with its points. */
export function ImageToSvgScene() {
    return (
        <>
            <span className="theme-fixed absolute top-[10%] left-[2%] block w-[46%] -rotate-4 bg-white p-4 shadow-[0_8px_18px_rgb(10_40_70/0.28)]">
                <span className="grid grid-cols-7">
                    {BLOCKS.join('')
                        .split('')
                        .map((on, index) => (
                            <i
                                key={index}
                                className="block aspect-square"
                                style={{ background: on === '1' ? '#0272ad' : '#fff' }}
                            />
                        ))}
                </span>
            </span>
            <span className="theme-fixed absolute top-[24%] right-[2%] block w-[46%] rotate-4 bg-white p-4 shadow-[0_8px_18px_rgb(10_40_70/0.28)]">
                <svg viewBox="0 0 100 100" className="block w-full">
                    <circle cx="50" cy="50" r="42" fill="#0272ad" stroke="#0a1a2a" strokeWidth="1.5" />
                    <path d="M27 8 H73 M27 92 H73" stroke="#0a1a2a" strokeWidth="1" />
                    {[
                        [50, 8],
                        [92, 50],
                        [50, 92],
                        [8, 50],
                        [27, 8],
                        [73, 8],
                        [27, 92],
                        [73, 92],
                    ].map(([x, y]) => (
                        <rect
                            key={`${x}-${y}`}
                            x={x - 3.5}
                            y={y - 3.5}
                            width="7"
                            height="7"
                            fill="#ffd84d"
                            stroke="#0a1a2a"
                        />
                    ))}
                </svg>
            </span>
            <SceneTag className="bottom-[5%] left-[18%] -rotate-3">Sharp at any size</SceneTag>
        </>
    );
}
