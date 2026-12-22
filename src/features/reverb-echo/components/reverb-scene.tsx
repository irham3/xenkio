import { SceneTag, Wave } from '@/components/tools/start-scene';

/** One sound, then the same sound coming back twice, each time smaller and fainter. */
export function ReverbScene() {
    return (
        <>
            <Wave className="top-[4%] left-0 w-[70%]" color="#0272ad" />
            <Wave className="top-[37%] left-[18%] w-[62%] scale-y-[0.7] opacity-60" color="#0272ad" />
            <Wave className="top-[64%] left-[36%] w-[54%] scale-y-[0.45] opacity-35" color="#0272ad" />
            <SceneTag className="top-[14%] right-0 rotate-4">Your sound</SceneTag>
            <SceneTag className="bottom-[10%] left-[4%] -rotate-3">Echo and room</SceneTag>
        </>
    );
}
