
import { useEffect, useState } from 'react';
import { encodeMessage, decodeMessage, getCapacity } from '../lib/steganography-utils';
import { toast } from 'sonner';
import { useLeaveGuard } from '@/lib/leave-guard';

export type SteganographyMode = 'encode' | 'decode';

/** Object URL that is revoked when replaced or on unmount. */
function useObjectUrl(): [string | null, (blob: Blob | null) => void] {
    const [url, setUrl] = useState<string | null>(null);
    useEffect(() => {
        if (!url) return;
        return () => URL.revokeObjectURL(url);
    }, [url]);
    const set = (blob: Blob | null) => setUrl(blob ? URL.createObjectURL(blob) : null);
    return [url, set];
}

export function useSteganography() {
    const [mode, setMode] = useState<SteganographyMode>('encode');
    const [selectedFile, setSelectedFile] = useState<File | null>(null);
    const [selectedImageUrl, setSelectedImage] = useObjectUrl();
    const [message, setMessage] = useState('');
    const [outputImageUrl, setOutputImage] = useObjectUrl();
    const [decodedMessage, setDecodedMessage] = useState<string | null>(null);
    const [isProcessing, setIsProcessing] = useState(false);
    useLeaveGuard(isProcessing);
    const [capacity, setCapacity] = useState<number | null>(null);

    const handleFileSelect = (file: File) => {
        if (!file.type.startsWith('image/')) {
            toast.error('Please select an image file');
            return;
        }

        // Check file size (limit to 5MB for browser performance)
        if (file.size > 5 * 1024 * 1024) {
            toast.error('Image is too large (max 5MB)');
            return;
        }

        setSelectedImage(file);
        setSelectedFile(file);
        setOutputImage(null);
        setDecodedMessage(null);
        setCapacity(null);
        getCapacity(file)
            .then(setCapacity)
            .catch(() => toast.error('Could not read this image'));
    };

    const handleProcess = async () => {
        if (!selectedFile) return;

        if (mode === 'encode') {
            if (!message) {
                toast.error('Please enter a message to hide');
                return;
            }
            setIsProcessing(true);
            const result = await encodeMessage(selectedFile, message);
            setIsProcessing(false);
            if (result.blob) {
                setOutputImage(result.blob);
                toast.success('Message hidden');
            } else if (result.error) {
                toast.error(result.error);
            }
        } else {
            setIsProcessing(true);
            const result = await decodeMessage(selectedFile);
            setIsProcessing(false);
            if (result.message) {
                setDecodedMessage(result.message);
                toast.success('Message revealed');
            } else {
                setDecodedMessage(null);
                toast.error(result.error ?? 'No hidden message found.');
            }
        }
    };

    const reset = () => {
        setSelectedFile(null);
        setSelectedImage(null);
        setMessage('');
        setOutputImage(null);
        setDecodedMessage(null);
        setCapacity(null);
    };

    return {
        mode,
        setMode,
        selectedFile,
        selectedImageUrl,
        message,
        setMessage,
        outputImageUrl,
        decodedMessage,
        isProcessing,
        capacity,
        handleFileSelect,
        handleProcess,
        reset
    };
}
