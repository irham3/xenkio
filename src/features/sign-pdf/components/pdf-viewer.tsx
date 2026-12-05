import Image from 'next/image';
import { BoxOverlay, PageStage, type LoadedPdf } from '../placement';
import type { PDFSignature } from '../types';

const MIN_SIZE = { width: 20, height: 10 };

interface PdfViewerProps {
    pdf: LoadedPdf;
    pageIndex: number;
    signatures: PDFSignature[];
    selectedId: string | null;
    onPageChange: (index: number) => void;
    onUpdate: (id: string, updates: Partial<PDFSignature>) => void;
    onRemove: (id: string) => void;
    onSelect: (id: string | null) => void;
}

export function PdfViewer({
    pdf,
    pageIndex,
    signatures,
    selectedId,
    onPageChange,
    onUpdate,
    onRemove,
    onSelect,
}: PdfViewerProps) {
    return (
        <PageStage pdf={pdf} pageIndex={pageIndex} onPageChange={onPageChange} onDeselect={() => onSelect(null)}>
            {signatures
                .filter((s) => s.pageIndex === pageIndex)
                .map((signature) => (
                    <BoxOverlay
                        key={signature.id}
                        page={pdf.pages[pageIndex]}
                        box={signature}
                        label="Signature"
                        selected={selectedId === signature.id}
                        minSize={MIN_SIZE}
                        keepAspect
                        onChange={(box) => onUpdate(signature.id, box)}
                        onSelect={() => onSelect(signature.id)}
                        onDeselect={() => onSelect(null)}
                        onRemove={() => onRemove(signature.id)}
                    >
                        <Image
                            src={signature.dataUrl}
                            alt=""
                            width={signature.imageWidth}
                            height={signature.imageHeight}
                            unoptimized
                            draggable={false}
                            className="pointer-events-none h-full w-full"
                        />
                    </BoxOverlay>
                ))}
        </PageStage>
    );
}
