import { createResampler } from './audio';
import type { Channel } from '../types';

export interface Sources {
    mic: boolean;
    /** Audio of a shared browser tab or the whole screen: the other people on a call. */
    call: boolean;
}

export interface Capture {
    pause(paused: boolean): void;
    stop(): void;
}

const TAP =
    "registerProcessor('tap',class extends AudioWorkletProcessor{process([[c]]){if(c)this.port.postMessage(c.slice());return true}})";

export function canCaptureCall(): boolean {
    return Boolean(navigator.mediaDevices?.getDisplayMedia);
}

/**
 * Feeds 16 kHz samples from each chosen source to `onSamples`. Call straight from a click: browsers only
 * allow screen sharing and audio start then.
 */
export async function startCapture(
    sources: Sources,
    onSamples: (channel: Channel, samples: Float32Array) => void,
    onEnded: () => void,
): Promise<Capture> {
    const context = new AudioContext();
    const streams: { channel: Channel; stream: MediaStream }[] = [];
    const stop = () => {
        streams.forEach(({ stream }) => stream.getTracks().forEach((track) => track.stop()));
        if (context.state !== 'closed') void context.close();
    };
    try {
        if (sources.call) {
            const display = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: true });
            streams.push({ channel: 'call', stream: display });
            if (display.getAudioTracks().length === 0) {
                throw new Error('No audio was shared. Choose the meeting tab and turn on "Share tab audio".');
            }
            // Ending the share from the browser's own bar ends the recording too.
            display.getTracks().forEach((track) => track.addEventListener('ended', onEnded));
        }
        if (sources.mic) {
            const stream = await navigator.mediaDevices.getUserMedia({
                // Noise suppression eats distant voices, and echo cancellation removes a call playing through
                // the speakers unless that call is recorded on its own track.
                audio: { echoCancellation: sources.call, noiseSuppression: false, autoGainControl: true },
            });
            streams.push({ channel: 'mic', stream });
        }
        const url = URL.createObjectURL(new Blob([TAP], { type: 'text/javascript' }));
        try {
            await context.audioWorklet.addModule(url);
        } finally {
            URL.revokeObjectURL(url);
        }
        await context.resume();
        for (const { channel, stream } of streams) {
            const tap = new AudioWorkletNode(context, 'tap');
            const resample = createResampler(context.sampleRate);
            tap.port.onmessage = (event: MessageEvent<Float32Array>) => onSamples(channel, resample(event.data));
            context.createMediaStreamSource(new MediaStream(stream.getAudioTracks())).connect(tap);
        }
    } catch (error) {
        stop();
        throw error;
    }
    return { pause: (paused) => void (paused ? context.suspend() : context.resume()), stop };
}
