import { ArrowRight } from '@phosphor-icons/react/dist/ssr';
import { PaperPage } from '@/components/shared/paper-page';
import { SceneTag } from '@/components/tools/start-scene';

/** A text file, a sheet and a slide deck on one side, the PDF on the other. */
export function OfficeScene() {
    return (
        <>
            <PaperPage title="DOCX" className="absolute top-0 left-[2%] -rotate-8" />
            <PaperPage title="XLSX" color="#486f17" className="absolute top-[18%] left-[10%] -rotate-2" />
            <PaperPage title="PPTX" color="#c43c14" className="absolute top-[36%] left-[18%] rotate-4" />
            <ArrowRight weight="bold" className="absolute top-[42%] left-[53%] size-12 text-[#0a1a2a]" />
            <PaperPage title="PDF" color="#0a1a2a" className="absolute top-[18%] right-0 rotate-3" />
            <SceneTag className="right-[2%] bottom-[6%] -rotate-3">One PDF</SceneTag>
        </>
    );
}
