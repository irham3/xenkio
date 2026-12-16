/**
 * Chrome's built-in AI (Gemini Nano) through the Prompt API. The browser owns the model: it downloads it, keeps it
 * and runs it on this device. TypeScript has no types for it yet, so only what is used is declared here.
 */
import { visibleReply } from './notes';

export type BuiltinAvailability = 'unavailable' | 'downloadable' | 'downloading' | 'available';

interface LanguageOptions {
    expectedInputs: { type: 'text'; languages: string[] }[];
    expectedOutputs: { type: 'text'; languages: string[] }[];
}

interface CreateOptions extends LanguageOptions {
    signal?: AbortSignal;
    monitor?: (monitor: EventTarget) => void;
}

interface Session {
    clone(options: { signal: AbortSignal }): Promise<Session>;
    promptStreaming(prompt: string, options: { signal: AbortSignal }): ReadableStream<string>;
    destroy(): void;
}

interface LanguageModelApi {
    availability(options: LanguageOptions): Promise<BuiltinAvailability>;
    create(options: CreateOptions): Promise<Session>;
}

const api = () => (globalThis as { LanguageModel?: LanguageModelApi }).LanguageModel;

// The prompts are in English or Indonesian and the transcript in the meeting's language.
const languages = (code: string): LanguageOptions => ({
    expectedInputs: [{ type: 'text', languages: [...new Set(['en', code])] }],
    expectedOutputs: [{ type: 'text', languages: [code] }],
});

/** 'unavailable' where the browser has no built-in AI, or it cannot write in this language. */
export async function builtinAvailability(code: string): Promise<BuiltinAvailability> {
    try {
        return (await api()?.availability(languages(code))) ?? 'unavailable';
    } catch {
        return 'unavailable';
    }
}

/** Has the browser fetch its model. Call it straight from a click: Chrome asks for one. */
export async function downloadBuiltin(code: string, onPercent: (percent: number) => void): Promise<void> {
    const session = await api()?.create({
        ...languages(code),
        monitor: (monitor) =>
            monitor.addEventListener('downloadprogress', (event) =>
                onPercent(Math.round((event as ProgressEvent).loaded * 100)),
            ),
    });
    session?.destroy();
}

export async function createBuiltinWriter(code: string) {
    const model = api();
    if (!model) throw new Error('This browser has no built-in AI');
    const abort = new AbortController();
    const { signal } = abort;
    const base = await model.create({ ...languages(code), signal });
    return {
        async generate(prompt: string, _maxTokens: number, onToken: (text: string) => void): Promise<string> {
            // A fresh copy each time, so one part of the transcript does not fill the context of the next.
            const session = await base.clone({ signal });
            try {
                const reader = session.promptStreaming(prompt, { signal }).getReader();
                let reply = '';
                for (;;) {
                    const { done, value } = await reader.read();
                    if (done) return visibleReply(reply).trim();
                    reply += value;
                    onToken(value);
                }
            } finally {
                session.destroy();
            }
        },
        dispose: () => {
            abort.abort();
            base.destroy();
        },
    };
}
