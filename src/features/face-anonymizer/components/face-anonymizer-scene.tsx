import { SceneTag, Snap } from '@/components/tools/start-scene';

const BLOCKS = [
    '#6b5a3a',
    '#c9c4b4',
    '#3a2f22',
    '#8d8574',
    '#2b2219',
    '#b59a62',
    '#6b5a3a',
    '#d8d6cf',
    '#a39b8a',
    '#3a2f22',
    '#8a7346',
    '#2b2219',
    '#d8d6cf',
    '#8d8574',
    '#2b2219',
    '#a39b8a',
];

/** A print with a patch of coarse blocks over the helmet, where a face would be. */
export function FaceAnonymizerScene() {
    return (
        <>
            <Snap className="top-[7%] left-[17%] w-[65%] md:left-[6%] md:w-[84%] rotate-3" photoClassName="object-top">
                <span className="absolute top-[15%] left-[60%] grid w-[18%] grid-cols-4">
                    {BLOCKS.map((color, index) => (
                        <i key={index} className="block aspect-square" style={{ background: color }} />
                    ))}
                </span>
                <span className="absolute top-[11%] left-[57%] block h-[34%] w-[24%] border-2 border-dashed border-[#ffd84d]" />
            </Snap>
            <SceneTag className="bottom-[5%] left-[3%] -rotate-3">Blur, pixels or a black box</SceneTag>
        </>
    );
}
