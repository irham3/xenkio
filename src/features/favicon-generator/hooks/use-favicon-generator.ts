import { useState, useCallback, useEffect, type SetStateAction } from 'react';
import JSZip from 'jszip';
import { saveAs } from 'file-saver';
import { toast } from 'sonner';
import { FaviconFile, FaviconSettings, FaviconResult } from '../types';
import { FAVICON_SIZES, ICO_SIZES, processIcon, createIco } from '../lib/icon-utils';
import { useLeaveGuard } from '@/lib/leave-guard';

function buildHeadSnippet(files: FaviconFile[], hasManifest: boolean): string {
    const names = new Set(files.map((f) => f.name));
    const lines: string[] = [];
    if (names.has('favicon.ico')) lines.push('<link rel="icon" href="/favicon.ico" sizes="48x48">');
    if (names.has('favicon-32x32.png'))
        lines.push('<link rel="icon" type="image/png" sizes="32x32" href="/favicon-32x32.png">');
    if (names.has('favicon-16x16.png'))
        lines.push('<link rel="icon" type="image/png" sizes="16x16" href="/favicon-16x16.png">');
    if (names.has('apple-touch-icon.png'))
        lines.push('<link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png">');
    if (hasManifest) lines.push('<link rel="manifest" href="/site.webmanifest">');
    return lines.join('\n') + '\n';
}

export function useFaviconGenerator() {
    const [file, setFile] = useState<File | null>(null);
    const [previewUrl, setPreviewUrl] = useState<string | null>(null);
    const [isProcessing, setIsProcessing] = useState(false);
    useLeaveGuard(isProcessing);
    const [result, setResult] = useState<FaviconResult | null>(null);
    const [settings, setSettingsState] = useState<FaviconSettings>({
        borderRadius: 0,
        padding: 0,
        backgroundColor: 'transparent',
        includeApple: true,
        includeAndroid: true,
        includeMS: true,
    });

    // Revoke object URLs when they are replaced or on unmount
    useEffect(() => {
        if (!previewUrl) return;
        return () => URL.revokeObjectURL(previewUrl);
    }, [previewUrl]);
    useEffect(() => {
        if (!result) return;
        return () => result.files.forEach((f) => URL.revokeObjectURL(f.url));
    }, [result]);

    // Any settings change makes the generated pack stale
    const setSettings = useCallback((next: SetStateAction<FaviconSettings>) => {
        setSettingsState(next);
        setResult(null);
    }, []);

    const handleFileChange = useCallback((selectedFile: File) => {
        setFile(selectedFile);
        setPreviewUrl(URL.createObjectURL(selectedFile));
        setResult(null);
    }, []);

    const generateFavicons = useCallback(async () => {
        if (!file) return;

        setIsProcessing(true);
        const src = URL.createObjectURL(file);
        try {
            const img = new Image();
            img.src = src;
            await img.decode();

            const generatedFiles: FaviconFile[] = [];
            const addFile = (name: string, blob: Blob, size: number, type: FaviconFile['type']) => {
                generatedFiles.push({ name, blob, width: size, height: size, type, url: URL.createObjectURL(blob) });
            };

            const wanted = FAVICON_SIZES.filter(
                (item) =>
                    item.group === 'core' ||
                    (item.group === 'apple' && settings.includeApple) ||
                    (item.group === 'android' && settings.includeAndroid),
            );
            for (const item of wanted) {
                addFile(
                    item.name,
                    await processIcon(img, item.size, settings, item.group === 'apple'),
                    item.size,
                    'png',
                );
            }

            if (settings.includeMS) {
                const icoImages = await Promise.all(
                    ICO_SIZES.map(async (size) => ({ size, png: await processIcon(img, size, settings) })),
                );
                addFile('favicon.ico', await createIco(icoImages), Math.max(...ICO_SIZES), 'ico');
            }

            const zip = new JSZip();
            generatedFiles.forEach((f) => {
                zip.file(f.name, f.blob);
            });

            if (settings.includeAndroid) {
                const manifest = {
                    name: 'App Name',
                    short_name: 'App',
                    icons: [
                        { src: '/android-chrome-192x192.png', sizes: '192x192', type: 'image/png' },
                        { src: '/android-chrome-512x512.png', sizes: '512x512', type: 'image/png' },
                    ],
                    theme_color: '#ffffff',
                    background_color: '#ffffff',
                    display: 'standalone',
                };
                zip.file('site.webmanifest', JSON.stringify(manifest, null, 2));
            }
            zip.file('head-snippet.html', buildHeadSnippet(generatedFiles, settings.includeAndroid));

            const zipBlob = await zip.generateAsync({ type: 'blob' });

            setResult({
                files: generatedFiles,
                zipBlob,
            });
        } catch (error) {
            console.error('Favicon generation failed:', error);
            toast.error('Could not generate favicons from this image');
        } finally {
            URL.revokeObjectURL(src);
            setIsProcessing(false);
        }
    }, [file, settings]);

    const downloadZip = useCallback(() => {
        if (!result?.zipBlob) return;
        saveAs(result.zipBlob, 'favicons.zip');
    }, [result]);

    const reset = useCallback(() => {
        setFile(null);
        setPreviewUrl(null);
        setResult(null);
    }, []);

    return {
        file,
        previewUrl,
        isProcessing,
        result,
        settings,
        setSettings,
        handleFileChange,
        generateFavicons,
        downloadZip,
        reset,
    };
}
