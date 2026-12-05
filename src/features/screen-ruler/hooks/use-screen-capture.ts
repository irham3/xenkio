import { useCallback, useState } from 'react';
import { toast } from 'sonner';

export function useScreenCapture(loadImageSource: (source: string, name: string) => void) {
    const [isCapturing, setIsCapturing] = useState(false);

    const captureScreen = useCallback(async () => {
        if (!navigator.mediaDevices?.getDisplayMedia) {
            toast.error('Screen capture is not available in this browser');
            return;
        }

        let stream: MediaStream | null = null;
        setIsCapturing(true);

        try {
            stream = await navigator.mediaDevices.getDisplayMedia({
                video: true,
                audio: false,
            });

            const video = document.createElement('video');
            video.srcObject = stream;
            video.muted = true;
            await video.play();
            // A timer, because animation frames pause while this tab is in the background.
            await new Promise((resolve) => setTimeout(resolve, 100));

            const width = video.videoWidth;
            const height = video.videoHeight;
            if (!width || !height) {
                throw new Error('Screen capture returned an empty frame');
            }

            const canvas = document.createElement('canvas');
            canvas.width = width;
            canvas.height = height;
            const ctx = canvas.getContext('2d');
            if (!ctx) {
                throw new Error('Canvas is unavailable');
            }
            ctx.drawImage(video, 0, 0, width, height);
            loadImageSource(canvas.toDataURL('image/png'), 'screen-capture.png');
            toast.success('Screen captured');
        } catch (error) {
            if (error instanceof DOMException && error.name === 'NotAllowedError') {
                toast.error('Screen capture was cancelled');
            } else {
                toast.error(error instanceof Error ? error.message : 'Unable to capture the screen');
            }
        } finally {
            stream?.getTracks().forEach((track) => track.stop());
            setIsCapturing(false);
        }
    }, [loadImageSource]);

    return { isCapturing, captureScreen };
}
