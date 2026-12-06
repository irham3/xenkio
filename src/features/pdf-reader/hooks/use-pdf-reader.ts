'use client';

import { useState, useCallback, useEffect, useRef } from 'react';
import type { PDFDocumentProxy } from 'pdfjs-dist';
import { loadPdf, destroyPdf, DEFAULT_ZOOM } from '../lib/pdf-renderer';

interface UsePdfReaderReturn {
    file: File | null;
    pdfDoc: PDFDocumentProxy | null;
    currentPage: number;
    totalPages: number;
    zoom: number;
    isLoading: boolean;
    error: string | null;
    handleFileUpload: (file: File) => void;
    nextPage: () => void;
    prevPage: () => void;
    goToPage: (page: number) => void;
    setZoom: (zoom: number) => void;
    resetReader: () => void;
}

export function usePdfReader(): UsePdfReaderReturn {
    const [file, setFile] = useState<File | null>(null);
    const [pdfDoc, setPdfDoc] = useState<PDFDocumentProxy | null>(null);
    const [currentPage, setCurrentPage] = useState(1);
    const [totalPages, setTotalPages] = useState(0);
    const [zoom, setZoomState] = useState(DEFAULT_ZOOM);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const pdfDocRef = useRef<PDFDocumentProxy | null>(null);
    // Bumped whenever a load is superseded, so a late result is thrown away.
    const loadIdRef = useRef(0);

    const releaseDocument = useCallback(() => {
        loadIdRef.current += 1;
        if (pdfDocRef.current) void destroyPdf(pdfDocRef.current);
        pdfDocRef.current = null;
    }, []);

    const handleFileUpload = useCallback(
        async (uploadedFile: File) => {
            if (uploadedFile.type !== 'application/pdf' && !uploadedFile.name.toLowerCase().endsWith('.pdf')) {
                setError('Please upload a valid PDF file.');
                return;
            }

            releaseDocument();
            const loadId = loadIdRef.current;
            setIsLoading(true);
            setError(null);
            setFile(uploadedFile);
            setPdfDoc(null);
            setTotalPages(0);
            setCurrentPage(1);

            try {
                const doc = await loadPdf(uploadedFile);
                if (loadId !== loadIdRef.current) {
                    void destroyPdf(doc);
                    return;
                }
                pdfDocRef.current = doc;
                setPdfDoc(doc);
                setTotalPages(doc.numPages);
            } catch (err) {
                if (loadId !== loadIdRef.current) return;
                setError(err instanceof Error ? err.message : 'Failed to load PDF');
            } finally {
                if (loadId === loadIdRef.current) setIsLoading(false);
            }
        },
        [releaseDocument],
    );

    const nextPage = useCallback(() => {
        setCurrentPage((prev) => Math.min(prev + 1, totalPages));
    }, [totalPages]);

    const prevPage = useCallback(() => {
        setCurrentPage((prev) => Math.max(prev - 1, 1));
    }, []);

    const goToPage = useCallback(
        (page: number) => {
            const clamped = Math.max(1, Math.min(page, totalPages));
            setCurrentPage(clamped);
        },
        [totalPages],
    );

    const setZoom = useCallback((newZoom: number) => {
        setZoomState(Math.max(0.5, Math.min(3, newZoom)));
    }, []);

    const resetReader = useCallback(() => {
        releaseDocument();
        setFile(null);
        setPdfDoc(null);
        setCurrentPage(1);
        setTotalPages(0);
        setZoomState(DEFAULT_ZOOM);
        setIsLoading(false);
        setError(null);
    }, [releaseDocument]);

    // Keyboard navigation
    useEffect(() => {
        if (!pdfDoc) return;

        // Up and down stay free for scrolling a zoomed page.
        function handleKeyDown(e: KeyboardEvent): void {
            if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
            if (e.target instanceof Element && e.target.closest('input, textarea, select, dialog')) return;
            if (e.key === 'ArrowRight' || e.key === 'PageDown') {
                e.preventDefault();
                setCurrentPage((prev) => Math.min(prev + 1, totalPages));
            } else if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
                e.preventDefault();
                setCurrentPage((prev) => Math.max(prev - 1, 1));
            }
        }

        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [pdfDoc, totalPages]);

    // Cleanup on unmount
    useEffect(() => releaseDocument, [releaseDocument]);

    return {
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
    };
}
