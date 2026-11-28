'use client';

import { useCallback, useState, useRef, useEffect } from 'react';
import { toast } from 'sonner';
import { useDropzone } from 'react-dropzone';
import { UploadSimple, FileText, ArrowsOut } from '@phosphor-icons/react/dist/ssr';

import { usePdfReader } from '../hooks/use-pdf-reader';
import { useGestureControl } from '../hooks/use-gesture-control';
import { PdfViewer } from './pdf-viewer';
import { PdfControls } from './pdf-controls';
import { GestureOverlay } from './gesture-overlay';
import { GestureGuide } from './gesture-guide';
import { AnimatePresence, motion } from 'motion/react';

const GUIDE_SEEN_KEY = 'xenkio-gesture-guide-seen';

function hasSeenGuide(): boolean {
    try {
        return localStorage.getItem(GUIDE_SEEN_KEY) !== null;
    } catch {
        return false;
    }
}

export function PdfReader() {
    const [isFullscreen, setIsFullscreen] = useState(false);
    const [isGuideDismissed, setIsGuideDismissed] = useState(false);
    const containerRef = useRef<HTMLDivElement>(null);

    const {
        file,
        pdfDoc,
        currentPage,
        totalPages,
        zoom,
        isLoading,
        error,
        handleFileUpload,
        nextPage,
        prevPage,
        goToPage,
        setZoom,
        resetReader,
    } = usePdfReader();

    const gesture = useGestureControl(nextPage, prevPage);

    // First activation only. Storage is read after the user turns gestures on, never during prerender.
    const showGestureGuide = gesture.isActive && !isGuideDismissed && !hasSeenGuide();

    const dismissGuide = useCallback(() => {
        setIsGuideDismissed(true);
        try {
            localStorage.setItem(GUIDE_SEEN_KEY, '1');
        } catch {
            // Storage is blocked: the guide may show again next visit.
        }
    }, []);

    const closeDocument = () => {
        // The camera must not outlive the reader view.
        gesture.stopGesture();
        resetReader();
    };

    const toggleFullscreen = useCallback(() => {
        const showError = () => toast.error('Full screen is not available in this browser.');
        if (document.fullscreenElement) {
            document.exitFullscreen().catch(showError);
        } else if (containerRef.current?.requestFullscreen) {
            containerRef.current.requestFullscreen().catch(showError);
        } else {
            showError();
        }
    }, []);

    // Also handle ESC key for fullscreen state
    useEffect(() => {
        const handler = () => setIsFullscreen(!!document.fullscreenElement);
        document.addEventListener('fullscreenchange', handler);
        return () => document.removeEventListener('fullscreenchange', handler);
    }, []);

    const { getRootProps, getInputProps, isDragActive } = useDropzone({
        // A rejected file still goes to the loader, which explains what is wrong.
        onDrop: (accepted, rejected) => {
            const dropped = accepted[0] ?? rejected[0]?.file;
            if (dropped) void handleFileUpload(dropped);
        },
        accept: { 'application/pdf': ['.pdf'] },
        multiple: false,
    });

    // Upload state
    if (!pdfDoc && !isLoading) {
        return (
            <div>
                <div
                    {...getRootProps()}
                    className={`dropzone flex cursor-pointer flex-col items-center gap-2 px-6 py-12 text-center ${isDragActive ? 'border-primary bg-primary-50' : ''}`}
                >
                    <input {...getInputProps()} />
                    <UploadSimple className="mb-2 size-10 text-primary" weight="duotone"/>
                    <p className="text-lg font-semibold text-ink">
                        {isDragActive ? 'Drop your PDF here' : 'Drop a PDF file or click to browse'}
                    </p>
                    <p className="text-sm text-gray-500">Your PDF is opened on this device and never uploaded</p>
                </div>

                {error && (
                    <div role="alert" className="mt-4 flex items-center gap-3 p-4 rounded-xl bg-red-50 border border-red-100">
                        <span className="text-sm text-red-700">{error}</span>
                    </div>
                )}

                <div className="mt-12 grid gap-8 border-t border-dashed border-gray-300 pt-10 md:grid-cols-3">
                    <section className="space-y-2">
                        <h2 className="text-lg font-semibold tracking-tight text-ink">Read PDF</h2>
                        <p className="text-sm leading-relaxed">Read PDF pages in your browser, with zoom and full screen</p>
                    </section>
                    <section className="space-y-2">
                        <h2 className="text-lg font-semibold tracking-tight text-ink">Gesture navigation</h2>
                        <p className="text-sm leading-relaxed">Swipe in the air to flip pages. Hands-free reading.</p>
                    </section>
                    <section className="space-y-2">
                        <h2 className="text-lg font-semibold tracking-tight text-ink">Local hand tracking</h2>
                        <p className="text-sm leading-relaxed">Camera frames stay on your device. The model downloads when you turn gestures on.</p>
                    </section>
                </div>
            </div>
        );
    }

    // Loading state
    if (isLoading) {
        return (
            <div className="flex flex-col items-center justify-center py-32">
                <FileText className="mb-3 size-10 animate-pulse text-primary" weight="duotone"/>
                <p className="text-sm font-medium text-gray-600">Loading PDF...</p>
                {file && (
                    <p className="text-xs text-gray-500 mt-1">{file.name}</p>
                )}
            </div>
        );
    }

    // Reader view
    return (
        <div ref={containerRef} className={`space-y-4 ${isFullscreen ? 'bg-washi p-6 h-full flex flex-col' : ''}`}>
            {/* Header info - Hide in fullscreen to maximize space */}
            {!isFullscreen && (
                <div className="panel flex items-center gap-3 py-1.5 pl-4 pr-1.5">
                    <FileText className="w-4 h-4 text-primary shrink-0"  weight="duotone"/>
                    <span className="text-sm font-medium text-ink truncate">
                        {file?.name}
                    </span>
                    <button
                        onClick={toggleFullscreen}
                        className="ml-auto flex size-11 shrink-0 items-center justify-center rounded-full text-gray-600 transition-colors hover:bg-washi-deep hover:text-ink"
                        title="Fullscreen"
                        aria-label="Enter fullscreen"
                    >
                        <ArrowsOut className="w-4 h-4"  weight="duotone"/>
                    </button>
                </div>
            )}

            {/* PDF Viewer with Page Turn Effect */}
            <div className={`relative flex-1 min-h-0 overflow-hidden rounded-xl border border-gray-200 bg-washi-deep`} style={{ perspective: '1200px' }}>
                <AnimatePresence mode="wait" initial={false}>
                    <motion.div
                        key={currentPage}
                        initial={{ x: '100%', rotateY: 30, opacity: 0 }}
                        animate={{ x: 0, rotateY: 0, opacity: 1 }}
                        exit={{ x: '-100%', rotateY: -30, opacity: 0 }}
                        transition={{
                            type: "spring",
                            stiffness: 200,
                            damping: 25,
                            mass: 0.8
                        }}
                        style={{ transformOrigin: 'left center' }}
                        className="h-full shadow-lift"
                    >
                        {pdfDoc && (
                            <PdfViewer
                                pdfDoc={pdfDoc}
                                currentPage={currentPage}
                                zoom={zoom}
                                isFullscreen={isFullscreen}
                            />
                        )}
                    </motion.div>
                </AnimatePresence>

                {/* Gesture Indicator in corner */}
                {gesture.isActive && (
                    <div className="absolute top-4 right-4 z-10">
                        <div className="flex items-center gap-2 px-3 py-1.5 rounded-full border border-primary-200 bg-white">
                            <span className="w-2 h-2 rounded-full bg-primary" />
                            <span className="text-xs font-semibold text-primary-900">Gesture mode</span>
                        </div>
                    </div>
                )}
            </div>

            {/* Controls */}
            <div className={isFullscreen ? 'mt-auto' : ''}>
                <PdfControls
                    currentPage={currentPage}
                    totalPages={totalPages}
                    zoom={zoom}
                    isGestureActive={gesture.isActive}
                    isGestureLoading={gesture.isModelLoading}
                    isFullscreen={isFullscreen}
                    onPrevPage={prevPage}
                    onNextPage={nextPage}
                    onGoToPage={goToPage}
                    onZoomChange={setZoom}
                    onToggleGesture={gesture.toggleGesture}
                    onToggleFullscreen={toggleFullscreen}
                    onReset={closeDocument}
                />
            </div>

            {gesture.error && (
                <div role="alert" className="flex flex-col gap-1 p-4 rounded-xl bg-red-50 border border-red-100">
                    <span className="text-sm font-semibold text-red-800">Gesture control unavailable</span>
                    <span className="text-sm text-red-700">{gesture.error}</span>
                </div>
            )}

            {/* Gesture Overlay with detection feedback */}
            <GestureOverlay
                videoRef={gesture.videoRef}
                isActive={gesture.isActive}
                isHandDetected={gesture.isHandDetected}
                lowLightWarning={gesture.lowLightWarning}
                isModelLoading={gesture.isModelLoading}
                gestureDirection={gesture.gestureDirection}
            />

            {/* Gesture Guide Modal (first-time onboarding) */}
            {showGestureGuide && (
                <GestureGuide onClose={dismissGuide} />
            )}
        </div>
    );
}
