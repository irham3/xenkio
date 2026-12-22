import { PaperPage } from '@/components/shared/paper-page';
import { SceneTag } from '@/components/tools/start-scene';

/** Three files squared up into one pile. */
export function MergeScene() {
    return (
        <>
            <PaperPage title="Contract" color="#0F4C74" className="absolute top-[10%] left-[3%] -rotate-9" />
            <PaperPage title="Photos" color="#486F17" className="absolute top-[4%] left-[32%] rotate-1" />
            <PaperPage title="Invoice" color="#B83A2B" className="absolute top-[12%] right-[3%] rotate-8" />
            <SceneTag className="bottom-[9%] left-[34%] -rotate-2">One PDF</SceneTag>
        </>
    );
}
