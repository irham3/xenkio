import type { ModelSpec } from './models';
import { visibleReply } from './notes';
import type { TimedText } from './windows';

export type EngineRequest =
    | { type: 'load'; spec: ModelSpec }
    | { type: 'asr'; audio: Float32Array; language: string; timestamps?: boolean }
    | { type: 'embed'; audio: Float32Array }
    | { type: 'generate'; prompt: string; maxTokens: number; repetitionPenalty: number };

export type EngineResponse =
    | { type: 'progress'; file: string; loaded: number; total: number }
    | { type: 'token'; text: string }
    | { type: 'done'; text?: string; chunks?: TimedText[]; vector?: Float32Array }
    | { type: 'error'; error: string };

type Run = (request: EngineRequest) => Promise<{ text?: string; chunks?: TimedText[]; vector?: Float32Array }>;

let run: Run | null = null;

const post = (message: EngineResponse) => self.postMessage(message);

const unexpected = () => Promise.reject(new Error('This model cannot do that'));

/** Without the model's labels for noises, such as *suara*. */
const withoutSounds = (text: string) => text.replace(/\*[^*]{1,30}\*/g, '');

async function load(spec: ModelSpec): Promise<Run> {
    const transformers = await import('@huggingface/transformers');
    transformers.env.allowLocalModels = false;
    // The service worker already saves every download for offline use.
    transformers.env.useBrowserCache = false;
    const options = {
        device: spec.device,
        // The runtime logs routine placement notes as errors; keep real errors only.
        session_options: { logSeverityLevel: 3 as const },
        dtype: spec.dtype,
        progress_callback: (info: { status: string; file?: string; loaded?: number; total?: number }) => {
            if (info.status === 'progress' && info.file?.includes('.onnx')) {
                post({ type: 'progress', file: info.file, loaded: info.loaded ?? 0, total: info.total ?? 0 });
            }
        },
    };

    if (spec.kind === 'asr') {
        const asr = await transformers.pipeline('automatic-speech-recognition', spec.repo, options);
        return async (request) => {
            if (request.type !== 'asr') return unexpected();
            const output = await asr(request.audio, {
                language: request.language,
                task: 'transcribe',
                chunk_length_s: 30,
                return_timestamps: request.timestamps,
            });
            const result = Array.isArray(output) ? output[0] : output;
            const chunks = result.chunks?.map(({ timestamp: [start, end], text }) => ({
                start,
                // The model can leave the end open, also when it stops long before the audio does.
                end: end ?? start,
                text: withoutSounds(text),
            }));
            return { text: withoutSounds(result.text).trim(), chunks };
        };
    }

    if (spec.kind === 'speaker') {
        const [processor, model] = await Promise.all([
            transformers.AutoProcessor.from_pretrained(spec.repo, options),
            transformers.AutoModel.from_pretrained(spec.repo, options),
        ]);
        return async (request) => {
            if (request.type !== 'embed') return unexpected();
            const output = await model(await processor(request.audio));
            const [tensor] = Object.values(output) as { data: Float32Array }[];
            return { vector: Float32Array.from(tensor.data) };
        };
    }

    const generator = await transformers.pipeline('text-generation', spec.repo, options);
    return async (request) => {
        if (request.type !== 'generate') return unexpected();
        const streamer = new transformers.TextStreamer(generator.tokenizer, {
            skip_prompt: true,
            skip_special_tokens: true,
            callback_function: (text: string) => post({ type: 'token', text }),
        });
        // Qwen reasons out loud unless told not to, which wastes the length meant for the notes.
        const content = spec.repo.includes('Qwen3-0.6B') ? `${request.prompt}\n/no_think` : request.prompt;
        const output = await generator([{ role: 'user', content }], {
            max_new_tokens: request.maxTokens,
            do_sample: false,
            repetition_penalty: request.repetitionPenalty,
            streamer,
        });
        const first = Array.isArray(output[0]) ? output[0][0] : output[0];
        const reply = first.generated_text;
        const text = typeof reply === 'string' ? reply : (reply.at(-1)?.content ?? '');
        return { text: visibleReply(text).trim() };
    };
}

self.addEventListener('message', async (event: MessageEvent<EngineRequest>) => {
    const request = event.data;
    try {
        if (request.type === 'load') {
            run = await load(request.spec);
            post({ type: 'done' });
        } else {
            if (!run) throw new Error('The model is not loaded');
            post({ type: 'done', ...(await run(request)) });
        }
    } catch (error) {
        post({ type: 'error', error: error instanceof Error ? error.message : String(error) });
    }
});
