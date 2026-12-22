import { CheckCircle, Trash } from '@phosphor-icons/react/dist/ssr';
import { SceneTag, Snap } from '@/components/tools/start-scene';

/** Three prints of one shot: one kept, two marked to remove. */
export function DuplicatePhotosScene() {
    return (
        <>
            <Snap className="top-[4%] left-[2%] w-[52%] -rotate-6" tape={false} photoClassName="object-top opacity-60">
                <Trash aria-hidden="true" weight="fill" className="absolute right-2 bottom-2 size-7 text-white" />
            </Snap>
            <Snap className="top-[11%] right-[2%] w-[52%] rotate-6" tape={false} photoClassName="object-top opacity-60">
                <Trash aria-hidden="true" weight="fill" className="absolute right-2 bottom-2 size-7 text-white" />
            </Snap>
            <Snap className="bottom-[3%] left-[19%] w-[62%] -rotate-1" photoClassName="object-top">
                <CheckCircle
                    aria-hidden="true"
                    weight="fill"
                    className="absolute bottom-2 left-2 size-10 rounded-full bg-[#0a1a2a] text-[#ffe08a]"
                />
            </Snap>
            <SceneTag className="right-[1%] bottom-[2%] rotate-3">Keep one</SceneTag>
        </>
    );
}
