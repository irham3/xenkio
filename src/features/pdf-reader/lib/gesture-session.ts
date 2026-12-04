import type { HandDetector } from '@tensorflow-models/hand-pose-detection';
import { whenCachingReady } from '@/lib/service-worker';
import { createSwipeTracker } from './swipe-tracker';
import type { GestureDirection } from '../types';

/** About 15 inferences per second is enough for swipes and spares the battery. */
const FRAME_INTERVAL_MS = 66;
const LOST_HAND_WARNING_MS = 3000;
const MAX_CONSECUTIVE_FAILURES = 30;

export interface GestureHandlers {
    onReady: () => void;
    onHand: (isDetected: boolean, isLongLost: boolean) => void;
    onSwipe: (direction: Exclude<GestureDirection, 'none'>) => void;
    onError: (message: string) => void;
}

/** TensorFlow.js is only downloaded once gestures are switched on. */
async function createHandDetector(): Promise<HandDetector> {
    const [tf, handPoseDetection] = await Promise.all([
        import('@tensorflow/tfjs-core'),
        import('@tensorflow-models/hand-pose-detection'),
        import('@tensorflow/tfjs-backend-webgl'),
    ]);
    if (!(await tf.setBackend('webgl'))) {
        throw new Error('WebGL is not available.');
    }
    await tf.ready();

    return handPoseDetection.createDetector(handPoseDetection.SupportedModels.MediaPipeHands, {
        runtime: 'tfjs',
        modelType: 'lite',
        maxHands: 1,
    });
}

let warmed = false;

/** Downloads TensorFlow.js and the hand model without the camera, so gestures also work offline. Rejects on failure. */
export async function warmHandModel(): Promise<void> {
    if (warmed) return;
    warmed = true;
    try {
        await whenCachingReady();
        (await createHandDetector()).dispose();
    } catch (error) {
        warmed = false;
        throw error;
    }
}

function describeCameraError(err: unknown): string {
    const name = err instanceof DOMException ? err.name : '';
    if (name === 'NotAllowedError' || name === 'SecurityError') {
        return 'Camera access was blocked. Allow the camera for this site in your browser settings and try again. If your browser never asked, the site itself is blocking the camera and gesture control is unavailable.';
    }
    if (name === 'NotFoundError' || name === 'OverconstrainedError') {
        return 'No camera was found on this device.';
    }
    if (name === 'NotReadableError' || name === 'AbortError') {
        return 'The camera could not be started. Close other apps that are using it and try again.';
    }
    return 'The camera could not be started.';
}

/**
 * Runs camera, model and detection loop until the returned function is called,
 * which is safe at any point, including while still loading.
 */
export function startGestureSession(video: HTMLVideoElement, handlers: GestureHandlers): () => void {
    let stopped = false;
    let stream: MediaStream | null = null;
    let detector: HandDetector | null = null;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let isEstimating = false;

    const disposeDetector = () => {
        detector?.dispose();
        detector = null;
    };

    const stop = () => {
        stopped = true;
        clearTimeout(timer);
        stream?.getTracks().forEach((track) => track.stop());
        stream = null;
        video.srcObject = null;
        // A model in the middle of an inference is disposed when that call returns.
        if (!isEstimating) disposeDetector();
    };

    const fail = (message: string, err: unknown) => {
        if (stopped) return;
        console.error('[Gesture]', err);
        stop();
        handlers.onError(message);
    };

    const run = async () => {
        if (!navigator.mediaDevices?.getUserMedia) {
            fail('This browser cannot access a camera on this page.', 'mediaDevices unavailable');
            return;
        }

        try {
            const camera = await navigator.mediaDevices.getUserMedia({
                video: { facingMode: 'user', width: 320, height: 240 },
            });
            if (stopped) {
                camera.getTracks().forEach((track) => track.stop());
                return;
            }
            stream = camera;
            camera.getVideoTracks().forEach((track) => {
                track.onended = () => fail('The camera was disconnected.', 'track ended');
            });
            video.srcObject = camera;
            await video.play();
        } catch (err) {
            fail(describeCameraError(err), err);
            return;
        }
        if (stopped) return;

        try {
            const created = await createHandDetector();
            if (stopped) {
                created.dispose();
                return;
            }
            detector = created;
        } catch (err) {
            fail('The hand tracking model could not be loaded. It needs WebGL and a network connection.', err);
            return;
        }

        handlers.onReady();
        const trackSwipe = createSwipeTracker();
        let lastSeen = performance.now();
        let failures = 0;

        const tick = async () => {
            const startedAt = performance.now();
            if (!document.hidden && detector) {
                try {
                    // The TensorFlow.js runtime reads the element's width and height attributes.
                    video.width = video.videoWidth;
                    video.height = video.videoHeight;
                    isEstimating = true;
                    const hands = await detector.estimateHands(video, { flipHorizontal: true });
                    isEstimating = false;
                    if (stopped) {
                        disposeDetector();
                        return;
                    }
                    failures = 0;
                    const wrist = hands[0]?.keypoints[0];
                    if (wrist) {
                        lastSeen = startedAt;
                        handlers.onHand(true, false);
                        const direction = trackSwipe(wrist.x / video.videoWidth, startedAt);
                        if (direction !== 'none') handlers.onSwipe(direction);
                    } else {
                        handlers.onHand(false, startedAt - lastSeen > LOST_HAND_WARNING_MS);
                    }
                } catch (err) {
                    isEstimating = false;
                    if (stopped) {
                        disposeDetector();
                        return;
                    }
                    if (++failures >= MAX_CONSECUTIVE_FAILURES) {
                        fail('Hand detection stopped working. Turn gestures on again.', err);
                    }
                }
            }
            if (!stopped) {
                const wait = Math.max(0, FRAME_INTERVAL_MS - (performance.now() - startedAt));
                timer = setTimeout(() => void tick(), wait);
            }
        };

        void tick();
    };

    void run();
    return stop;
}
