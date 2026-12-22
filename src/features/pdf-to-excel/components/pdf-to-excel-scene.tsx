import { PaperPage } from '@/components/shared/paper-page';
import { SceneTag } from '@/components/tools/start-scene';

/** A table on a page, lifted into spreadsheet cells. */
export function PdfToExcelScene() {
    return (
        <>
            <PaperPage title="Invoice" className="theme-fixed absolute top-[4%] left-[3%] -rotate-6" />
            <span className="theme-fixed absolute top-[36%] left-[22%] z-10 grid w-[76%] rotate-2 grid-cols-[2fr_1fr_1fr] gap-px border border-[#7f97a8] bg-[#7f97a8] text-[0.9375rem] text-[#0a1a2a] shadow-[0_8px_18px_rgb(10_40_70/0.28)]">
                {['Item', 'Qty', 'Price', 'Rose bush', '24', '288', 'Planting', '3', '180', 'Delivery', '1', '12'].map(
                    (cell, index) => (
                        <span
                            key={index}
                            className={index < 3 ? 'bg-[#dcebc8] px-2 py-1.5 font-semibold' : 'bg-white px-2 py-1.5'}
                        >
                            {cell}
                        </span>
                    ),
                )}
            </span>
            <SceneTag className="top-[10%] right-[6%] rotate-3">Rows and columns</SceneTag>
        </>
    );
}
