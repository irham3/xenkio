import { SceneTag, Snap } from '@/components/tools/start-scene';

const HANDLES = ['-top-2 -left-2', '-top-2 -right-2', '-bottom-2 -left-2', '-bottom-2 -right-2'];

/** A print with a crop frame: the rule of thirds inside, everything outside dimmed. */
export function ImageCropperScene() {
    return (
        <>
            <Snap
                className="top-[5%] left-[16%] w-[68%] md:left-[3%] md:w-[94%]"
                tape="blue"
                photoClassName="object-top"
            >
                <span className="absolute top-[5%] left-[24%] block h-[76%] w-[58%] border-2 border-white shadow-[0_0_0_999px_rgb(255_255_255/0.68)]">
                    <i className="absolute inset-y-0 left-1/3 w-1/3 border-x border-white/60" />
                    <i className="absolute inset-x-0 top-1/3 h-1/3 border-y border-white/60" />
                    {HANDLES.map((position) => (
                        <i
                            key={position}
                            className={`absolute size-4 border-2 border-[#0a1a2a] bg-white ${position}`}
                        />
                    ))}
                </span>
            </Snap>
            <SceneTag className="bottom-[4%] left-[8%] -rotate-2">Keep what is inside</SceneTag>
        </>
    );
}
