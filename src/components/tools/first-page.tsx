'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Image from 'next/image';
import { openPdf, renderPdfPage } from '@/lib/pdf-preview';
import { cn } from '@/lib/utils';

const RENDER_WIDTH = 560;

/** The first page of a PDF as a print on the desk. A locked or damaged file stays a blank sheet. */
export function FirstPage({ file, className }: { file: File; className?: string }) {
    const slotRef = useRef<HTMLDivElement>(null);
    const [ratio, setRatio] = useState(Math.SQRT1_2);

    useEffect(() => {
        const slot = slotRef.current;
        if (!slot) return;
        const controller = new AbortController();
        const opening = openPdf(file);
        opening
            .then(({ document }) => renderPdfPage(document, 1, { width: RENDER_WIDTH }, controller.signal))
            .then(
                (canvas) => {
                    canvas.className = 'size-full';
                    setRatio(canvas.width / canvas.height);
                    slot.replaceChildren(canvas);
                },
                () => undefined, // the tool itself says why a file cannot be read
            );
        return () => {
            controller.abort();
            slot.replaceChildren();
            opening.then(
                (pdf) => pdf.close(),
                () => undefined,
            );
        };
    }, [file]);

    return (
        <div
            ref={slotRef}
            role="img"
            aria-label={`First page of ${file.name}`}
            style={{ aspectRatio: ratio }}
            className={cn('theme-fixed w-full max-w-sm -rotate-1 bg-white shadow-lift', className)}
        />
    );
}

/** A sheet carrying only the file name, for a file that has no page to show yet. */
export function NameSheet({ name }: { name: string }) {
    return (
        <div className="theme-fixed mx-auto flex aspect-[1/1.414] w-full max-w-sm -rotate-1 items-center justify-center bg-white p-8 shadow-lift">
            <p className="text-center text-xl font-semibold break-all text-gray-900">{name}</p>
        </div>
    );
}

/** A picture file as a print on the desk. */
export function PicturePrint({ file }: { file: File }) {
    const url = useMemo(() => URL.createObjectURL(file), [file]);
    useEffect(() => () => URL.revokeObjectURL(url), [url]);

    return (
        <Image
            src={url}
            alt={file.name}
            width={0}
            height={0}
            unoptimized
            className="mx-auto h-auto max-h-[70vh] w-auto max-w-full shadow-lift"
        />
    );
}
