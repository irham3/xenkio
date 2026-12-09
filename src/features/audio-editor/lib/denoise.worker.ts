import { Rnnoise } from '@shiguredo/rnnoise-wasm';
import { denoiseChannel } from './denoise-frames';

export interface DenoiseRequest {
    channels: Float32Array[];
}

export type DenoiseReply =
    | { type: 'progress'; progress: number }
    | { type: 'done'; channels: Float32Array<ArrayBuffer>[] }
    | { type: 'error' };

const reply = (message: DenoiseReply, transfer: Transferable[] = []) => self.postMessage(message, { transfer });

self.onmessage = async (event: MessageEvent<DenoiseRequest>) => {
    try {
        const rnnoise = await Rnnoise.load();
        const { channels } = event.data;
        let sent = 0;
        const out = channels.map((channel, index) => {
            const state = rnnoise.createDenoiseState();
            const result = denoiseChannel(
                channel,
                rnnoise.frameSize,
                (frame) => state.processFrame(frame),
                (done) => {
                    const progress = (index + done) / channels.length;
                    if (progress - sent >= 0.02) {
                        sent = progress;
                        reply({ type: 'progress', progress });
                    }
                },
            );
            state.destroy();
            return result;
        });
        reply(
            { type: 'done', channels: out },
            out.map((channel) => channel.buffer),
        );
    } catch {
        reply({ type: 'error' });
    }
};
