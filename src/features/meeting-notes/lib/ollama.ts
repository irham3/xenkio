/** Fixed to this computer, so a transcript can never be sent to another machine. */
const BASE = 'http://127.0.0.1:11434';
/** Characters of transcript read at once; Ollama is given a context large enough for them. */
export const OLLAMA_CHUNK_CHARS = 24_000;
const CONTEXT_TOKENS = 16_384;

interface Tag {
    name: string;
    remote_host?: string;
    capabilities?: string[];
}

/** Models that run here and write text. Cloud models are left out: they send the text away. */
export function localModels(tags: Tag[]): string[] {
    return tags
        .filter((tag) => !tag.remote_host && !/[-:]cloud$/.test(tag.name))
        .filter((tag) => tag.capabilities?.includes('completion') ?? !/embed/i.test(tag.name))
        .map((tag) => tag.name);
}

export async function listOllamaModels(): Promise<string[]> {
    const response = await fetch(`${BASE}/api/tags`, { signal: AbortSignal.timeout(5000), cache: 'no-store' });
    if (!response.ok) throw new Error(`Ollama answered ${response.status}`);
    const body = (await response.json()) as { models?: Tag[] };
    return localModels(body.models ?? []);
}

/** Passes each piece of a streamed reply to `onToken` and returns the whole reply. */
export async function readReply(stream: ReadableStream<Uint8Array>, onToken: (text: string) => void): Promise<string> {
    const reader = stream.getReader();
    const decoder = new TextDecoder();
    let buffer = '';
    let reply = '';
    for (;;) {
        const { done, value } = await reader.read();
        buffer += decoder.decode(value, { stream: !done });
        const lines = buffer.split('\n');
        buffer = done ? '' : (lines.pop() ?? '');
        for (const line of lines) {
            if (!line.trim()) continue;
            const part = JSON.parse(line) as { message?: { content?: string }; error?: string };
            if (part.error) throw new Error(part.error);
            const text = part.message?.content;
            if (text) {
                reply += text;
                onToken(text);
            }
        }
        if (done) return reply.replace(/<think>[\s\S]*?<\/think>/g, '').trim();
    }
}

export function createOllama(model: string) {
    const abort = new AbortController();
    return {
        async generate(prompt: string, _maxTokens: number, onToken: (text: string) => void): Promise<string> {
            const response = await fetch(`${BASE}/api/chat`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                signal: abort.signal,
                body: JSON.stringify({
                    model,
                    messages: [{ role: 'user', content: prompt }],
                    options: { num_ctx: CONTEXT_TOKENS, temperature: 0.2 },
                }),
            });
            if (!response.ok || !response.body) throw new Error(`Ollama answered ${response.status}`);
            return readReply(response.body, onToken);
        },
        dispose: () => abort.abort(),
    };
}
