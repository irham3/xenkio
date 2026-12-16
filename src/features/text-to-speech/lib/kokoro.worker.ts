import type { KokoroTTS } from 'kokoro-js';
import { KOKORO_MODELS, KOKORO_REPO, type KokoroRequest, type KokoroResponse, type KokoroSize } from '../kokoro';

let model: Promise<KokoroTTS> | null = null;

async function load(size: KokoroSize): Promise<KokoroTTS> {
    const [{ env }, { KokoroTTS }] = await Promise.all([import('@huggingface/transformers'), import('kokoro-js')]);
    env.allowLocalModels = false;
    // The service worker already saves every download for offline use; a second copy would double the storage.
    env.useBrowserCache = false;
    const { dtype, device } = KOKORO_MODELS[size];
    return KokoroTTS.from_pretrained(KOKORO_REPO, { dtype, device });
}

function post(message: KokoroResponse, transfer: Transferable[] = []) {
    self.postMessage(message, { transfer });
}

self.onmessage = async ({ data }: MessageEvent<KokoroRequest>) => {
    try {
        // The page ends this worker before asking for the other size.
        const tts = await (model ??= load(data.size));
        // One sentence at a time, so the first one plays while the rest is still being made.
        for (const chunk of data.chunks) {
            const { audio, sampling_rate } = await tts.generate(chunk, { voice: data.voice, speed: data.speed });
            const samples = new Float32Array(audio);
            post({ type: 'audio', samples, rate: sampling_rate }, [samples.buffer]);
        }
        post({ type: 'done' });
    } catch (error) {
        model = null;
        post({ type: 'error', error: error instanceof Error ? error.message : String(error) });
    }
};
