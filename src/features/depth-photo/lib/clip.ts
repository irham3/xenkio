import {
    BufferTarget,
    CanvasSource,
    Mp4OutputFormat,
    Output,
    QUALITY_HIGH,
    WebMOutputFormat,
    getFirstEncodableVideoCodec,
} from 'mediabunny';
import { camera, type Path } from './motion';
import { createRenderer } from './renderer';

export const CLIP_SECONDS = 4;
const FPS = 30;
const MAX_SIDE = 1280;

/** One seamless loop of the moving picture, as MP4 where the browser can encode it and WebM otherwise. */
export async function makeClip(
    photo: HTMLCanvasElement,
    depth: HTMLCanvasElement,
    path: Path,
    strength: number,
    onProgress: (ratio: number) => void,
): Promise<{ blob: Blob; extension: 'mp4' | 'webm' }> {
    const scale = Math.min(1, MAX_SIDE / Math.max(photo.width, photo.height));
    const canvas = document.createElement('canvas');
    // Video encoders want even sizes
    canvas.width = Math.max(2, Math.round((photo.width * scale) / 2) * 2);
    canvas.height = Math.max(2, Math.round((photo.height * scale) / 2) * 2);
    const codec = await getFirstEncodableVideoCodec(['avc', 'vp9', 'vp8'], {
        width: canvas.width,
        height: canvas.height,
    });
    if (!codec) throw new Error('This browser cannot make video. Use a recent Chrome, Edge, Safari or Firefox.');
    const mp4 = codec === 'avc';

    const renderer = createRenderer(canvas, photo, depth);
    const target = new BufferTarget();
    const output = new Output({
        format: mp4 ? new Mp4OutputFormat({ fastStart: 'in-memory' }) : new WebMOutputFormat(),
        target,
    });
    try {
        const source = new CanvasSource(canvas, { codec, bitrate: QUALITY_HIGH });
        output.addVideoTrack(source, { frameRate: FPS });
        await output.start();
        const frames = CLIP_SECONDS * FPS;
        for (let frame = 0; frame < frames; frame++) {
            renderer.draw(camera(path, frame / frames, strength));
            await source.add(frame / FPS, 1 / FPS);
            onProgress((frame + 1) / frames);
        }
        await output.finalize();
    } finally {
        renderer.dispose();
    }
    if (!target.buffer) throw new Error('The video came out empty.');
    return {
        blob: new Blob([target.buffer], { type: mp4 ? 'video/mp4' : 'video/webm' }),
        extension: mp4 ? 'mp4' : 'webm',
    };
}
