'use client';

import {
    useCallback,
    useEffect,
    useRef,
    useState,
    type ComponentType,
    type KeyboardEvent,
    type ReactNode,
    type RefObject,
} from 'react';
import { File as FileIcon, FileImage, FilePdf, FileVideo } from '@phosphor-icons/react/dist/ssr';
import * as HoverCardPrimitive from '@radix-ui/react-hover-card';
import { HoverCard, HoverCardContent, HoverCardTrigger } from '@/components/ui/hover-card';
import { useBlobSrc } from '@/components/tools/media-preview';
import { useMediaQuery } from '@/hooks/use-media-query';
import { kindOf } from '@/lib/file-kinds';
import { openPdf, queueThumbnail, renderPdfPage, type OpenPdf } from '@/lib/pdf-preview';
import { cn } from '@/lib/utils';

const THUMBNAIL_WIDTH = 88; // twice the frame, so a landscape page still fills its height
const PREVIEW_WIDTH = 368;
const A4_RATIO = 1 / Math.SQRT2;

const FRAME = 'h-14 w-11 shrink-0 overflow-hidden rounded-lg border border-gray-300';
const THUMBNAIL = 'theme-fixed bg-white transition-colors hover:border-primary-700';
const PAGE = 'theme-fixed border border-gray-200 bg-white';

interface FilePreviewProps {
    file: Blob;
    name: string;
    /** Sizes the thumbnail when the default frame does not suit the row. */
    className?: string;
}

/** A small picture of a file. Hover, focus or tap shows it large, with every page when it is a PDF. */
export function FilePreview(props: FilePreviewProps) {
    const kind = kindOf(props.name, props.file.type);
    if (kind === 'pdf') return <PdfFilePreview {...props} />;
    if (kind === 'image' || props.file.type === 'image/svg+xml') return <ImageFilePreview {...props} />;
    if (kind === 'video') return <VideoFilePreview {...props} />;
    return <NoPreview icon={FileIcon} className={props.className} />;
}

interface NoPreviewProps {
    icon: ComponentType<{ className?: string; weight?: 'bold' }>;
    className?: string;
}

function NoPreview({ icon: Icon, className }: NoPreviewProps) {
    return (
        <div aria-hidden className={cn(FRAME, 'flex items-center justify-center bg-washi text-gray-600', className)}>
            <Icon className="size-5" weight="bold" />
        </div>
    );
}

interface PreviewCardProps {
    name: string;
    thumbnail?: ReactNode;
    triggerClassName?: string;
    detail?: string;
    scrollRef?: RefObject<HTMLDivElement | null>;
    children: ReactNode;
}

function PreviewCard({ name, thumbnail, triggerClassName, detail, scrollRef, children }: PreviewCardProps) {
    const [isOpen, setIsOpen] = useState(false);

    // Focus stays on the thumbnail, so the arrow keys scroll the card from there.
    const scrollWithKeys = (event: KeyboardEvent) => {
        const scroller = scrollRef?.current;
        if (!scroller) return;
        const step = { ArrowDown: 60, ArrowUp: -60, PageDown: 360, PageUp: -360 }[event.key];
        if (!step) return;
        event.preventDefault();
        scroller.scrollBy({ top: step });
    };

    return (
        <HoverCard open={isOpen} onOpenChange={setIsOpen} openDelay={150} closeDelay={120}>
            <HoverCardTrigger asChild>
                <button
                    type="button"
                    aria-label={`Preview ${name}`}
                    aria-expanded={isOpen}
                    onClick={() => setIsOpen(true)}
                    onKeyDown={scrollWithKeys}
                    className={cn(
                        'cursor-zoom-in focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-700',
                        triggerClassName,
                    )}
                >
                    {thumbnail}
                </button>
            </HoverCardTrigger>
            <HoverCardPrimitive.Portal>
                <HoverCardContent
                    side="right"
                    align="center"
                    sideOffset={10}
                    collisionPadding={12}
                    className="flex max-h-[min(34rem,var(--radix-hover-card-content-available-height))] w-auto max-w-(--radix-hover-card-content-available-width) flex-col overflow-hidden rounded-2xl border-gray-300 bg-surface p-0 shadow-medium motion-reduce:animate-none"
                >
                    <div className="flex w-0 min-w-full items-baseline gap-3 border-b border-gray-200 px-3 py-2 text-xs">
                        <p className="min-w-0 flex-1 truncate font-medium text-ink">{name}</p>
                        {detail && <p className="shrink-0 text-gray-600">{detail}</p>}
                    </div>
                    {children}
                </HoverCardContent>
            </HoverCardPrimitive.Portal>
        </HoverCard>
    );
}

function ImageFilePreview({ file, name, className }: FilePreviewProps) {
    const thumbnailRef = useBlobSrc(file);
    const [isBroken, setIsBroken] = useState(false);

    if (isBroken) return <NoPreview icon={FileImage} className={className} />;
    return (
        <PreviewCard
            name={name}
            triggerClassName={cn(FRAME, THUMBNAIL, className)}
            thumbnail={
                // eslint-disable-next-line @next/next/no-img-element -- a file on this device
                <img
                    ref={thumbnailRef}
                    alt=""
                    loading="lazy"
                    decoding="async"
                    className="size-full object-cover object-top"
                    onError={() => setIsBroken(true)}
                />
            }
        >
            <LargeImage file={file} name={name} />
        </PreviewCard>
    );
}

function LargeImage({ file, name }: FilePreviewProps) {
    const imageRef = useBlobSrc(file);
    return (
        <div className="flex min-h-0 justify-center bg-washi p-3">
            {/* eslint-disable-next-line @next/next/no-img-element -- a file on this device */}
            <img
                ref={imageRef}
                alt={name}
                className={cn(PAGE, 'max-h-[min(30rem,60vh)] min-h-0 w-auto max-w-full object-contain sm:max-w-96')}
            />
        </div>
    );
}

function VideoFilePreview({ file, name, className }: FilePreviewProps) {
    const thumbnailRef = useBlobSrc(file);
    const [isBroken, setIsBroken] = useState(false);

    if (isBroken) return <NoPreview icon={FileVideo} className={className} />;
    return (
        <PreviewCard
            name={name}
            triggerClassName={cn(FRAME, THUMBNAIL, className)}
            thumbnail={
                <video
                    ref={thumbnailRef}
                    muted
                    playsInline
                    preload="metadata"
                    className="size-full object-cover"
                    // Safari paints no frame until the video is moved off its start.
                    onLoadedMetadata={({ currentTarget }) => {
                        currentTarget.currentTime = Math.min(0.1, currentTarget.duration / 2);
                    }}
                    onError={() => setIsBroken(true)}
                />
            }
        >
            <LargeVideo file={file} name={name} />
        </PreviewCard>
    );
}

function LargeVideo({ file, name }: FilePreviewProps) {
    const videoRef = useBlobSrc(file);
    const reducesMotion = useMediaQuery('(prefers-reduced-motion: reduce)');
    return (
        <div className="flex min-h-0 justify-center bg-washi p-3">
            <video
                ref={videoRef}
                aria-label={name}
                autoPlay={!reducesMotion}
                controls={reducesMotion}
                loop
                muted
                playsInline
                className="max-h-[min(30rem,60vh)] w-auto max-w-full sm:max-w-96"
            />
        </div>
    );
}

function PdfFilePreview({ file, name, className }: FilePreviewProps) {
    const [thumbnail, setThumbnail] = useState<{ canvas: HTMLCanvasElement; pageCount: number } | null>(null);
    const [hasFailed, setHasFailed] = useState(false);

    useEffect(() => {
        const controller = new AbortController();
        queueThumbnail(file, THUMBNAIL_WIDTH, controller.signal).then(setThumbnail, () => {
            // A locked or damaged PDF has nothing to show; the tool itself reports why.
            if (!controller.signal.aborted) setHasFailed(true);
        });
        return () => controller.abort();
    }, [file]);

    if (hasFailed || !thumbnail) return <NoPreview icon={FilePdf} className={className} />;
    const { canvas, pageCount } = thumbnail;
    return (
        <PdfPreviewCard
            file={file}
            name={name}
            pageCount={pageCount}
            ratio={canvas.width / canvas.height}
            triggerClassName={cn(FRAME, THUMBNAIL, className)}
            thumbnail={<CanvasSlot canvas={canvas} />}
        />
    );
}

interface PdfPreviewCardProps {
    file: Blob;
    name: string;
    pageCount: number;
    /** Width over height of the first page, so the sheets have their shape before they are drawn. */
    ratio?: number;
    /** Extra clockwise turn in degrees, on top of each page's own. */
    rotation?: number;
    triggerClassName?: string;
    thumbnail?: ReactNode;
}

/** Opens every page of a PDF in a scrollable card. Without a thumbnail it is a clear layer over the caller's own. */
export function PdfPreviewCard({
    file,
    name,
    pageCount,
    ratio = A4_RATIO,
    rotation = 0,
    triggerClassName,
    thumbnail,
}: PdfPreviewCardProps) {
    const scrollRef = useRef<HTMLDivElement>(null);
    return (
        <PreviewCard
            name={name}
            triggerClassName={triggerClassName}
            detail={`${pageCount} ${pageCount === 1 ? 'page' : 'pages'}`}
            scrollRef={scrollRef}
            thumbnail={thumbnail}
        >
            <div
                ref={scrollRef}
                data-lenis-prevent
                className="min-h-0 w-98 max-w-full overflow-y-auto overscroll-contain bg-washi p-3"
            >
                <PdfPages file={file} pageCount={pageCount} ratio={ratio} rotation={rotation} />
            </div>
        </PreviewCard>
    );
}

/** Puts an already drawn canvas in the page. */
function CanvasSlot({ canvas }: { canvas: HTMLCanvasElement }) {
    const slotRef = useCallback(
        (slot: HTMLSpanElement | null) => {
            slot?.replaceChildren(canvas);
        },
        [canvas],
    );
    return <span ref={slotRef} className="block size-full *:size-full *:object-cover *:object-top" />;
}

interface PdfPagesProps {
    file: Blob;
    pageCount: number;
    ratio: number;
    rotation: number;
}

function PdfPages({ file, pageCount, ratio, rotation }: PdfPagesProps) {
    const [pdf, setPdf] = useState<OpenPdf | null>(null);

    useEffect(() => {
        let isClosed = false;
        const opening = openPdf(file);
        opening.then(
            (opened) => {
                if (!isClosed) setPdf(opened);
            },
            () => undefined, // the thumbnail already proved the file opens; blank pages stay if it is gone
        );
        return () => {
            isClosed = true;
            opening.then(
                (opened) => opened.close(),
                () => undefined,
            );
        };
    }, [file]);

    return (
        <ol className="space-y-3">
            {Array.from({ length: pageCount }, (_, index) => (
                <PdfPage key={index} pdf={pdf} pageNumber={index + 1} ratio={ratio} rotation={rotation} />
            ))}
        </ol>
    );
}

interface PdfPageProps {
    pdf: OpenPdf | null;
    pageNumber: number;
    ratio: number;
    rotation: number;
}

/** Draws its page only while it is in view, so a long document never holds every page in memory. */
function PdfPage({ pdf, pageNumber, ratio, rotation }: PdfPageProps) {
    const frameRef = useRef<HTMLDivElement>(null);
    const [isVisible, setIsVisible] = useState(false);
    const [pageRatio, setPageRatio] = useState(ratio);

    useEffect(() => {
        const frame = frameRef.current;
        if (!frame) return;
        const observer = new IntersectionObserver(([entry]) => setIsVisible(entry.isIntersecting));
        observer.observe(frame);
        return () => observer.disconnect();
    }, []);

    useEffect(() => {
        const frame = frameRef.current;
        if (!pdf || !isVisible || !frame) return;
        const controller = new AbortController();
        renderPdfPage(pdf.document, pageNumber, { width: PREVIEW_WIDTH, rotation }, controller.signal).then(
            (canvas) => {
                canvas.className = 'size-full';
                setPageRatio(canvas.width / canvas.height);
                frame.replaceChildren(canvas);
            },
            () => undefined, // scrolled past, or a page pdf.js cannot draw: the blank sheet stays
        );
        return () => {
            controller.abort();
            frame.replaceChildren();
        };
    }, [pdf, isVisible, pageNumber, rotation]);

    return (
        <li>
            <div
                ref={frameRef}
                role="img"
                aria-label={`Page ${pageNumber}`}
                style={{ aspectRatio: pageRatio }}
                className={PAGE}
            />
            <p className="pt-1 text-center text-xs tabular-nums text-gray-600">{pageNumber}</p>
        </li>
    );
}
