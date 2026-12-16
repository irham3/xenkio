'use client';

import { useEffect, useRef } from 'react';

/** A picture of the file that exists only while it is on the page. */
export function Thumb({ file, alt }: { file: File; alt: string }) {
    const image = useRef<HTMLImageElement>(null);

    useEffect(() => {
        const url = URL.createObjectURL(file);
        if (image.current) image.current.src = url;
        return () => URL.revokeObjectURL(url);
    }, [file]);

    // eslint-disable-next-line @next/next/no-img-element -- a local object URL
    return <img ref={image} alt={alt} loading="lazy" decoding="async" className="size-full object-contain" />;
}
