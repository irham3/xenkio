import { TOKENIZERS, type Tokenizer } from '../tokenizers';
import { toSegments, type Segment } from './segments';

/** Highlighting more than this makes the page slow; the count still covers everything. */
export const HIGHLIGHT_LIMIT = 5_000;

export interface CountRequest {
    request: number;
    tokenizer: string;
    text: string;
}

export type CountResponse =
    { request: number; count: number; segments: Segment[] } | { request: number; error: string };

interface Codec {
    encode: (text: string) => number[];
    decode: (ids: number[]) => string;
}

async function load(tokenizer: Tokenizer): Promise<Codec> {
    if (tokenizer.kind === 'tiktoken') {
        const [{ Tiktoken }, { default: ranks }] = await Promise.all([
            import('js-tiktoken/lite'),
            tokenizer.encoding === 'o200k_base'
                ? import('js-tiktoken/ranks/o200k_base')
                : import('js-tiktoken/ranks/cl100k_base'),
        ]);
        const encoding = new Tiktoken(ranks);
        // Text that looks like a special token is counted as the ordinary text the person typed.
        return { encode: (text) => encoding.encode(text, [], []), decode: (ids) => encoding.decode(ids) };
    }
    const { AutoTokenizer, env } = await import('@huggingface/transformers');
    env.allowLocalModels = false;
    // The service worker already saves every download for offline use; a second copy would double the storage.
    env.useBrowserCache = false;
    const hub = await AutoTokenizer.from_pretrained(tokenizer.repo, { revision: tokenizer.revision });
    return {
        encode: (text) => hub.encode(text, { add_special_tokens: false }),
        decode: (ids) => hub.decode(ids, { skip_special_tokens: false, clean_up_tokenization_spaces: false }),
    };
}

const codecs = new Map<string, Promise<Codec>>();

self.onmessage = async ({ data }: MessageEvent<CountRequest>) => {
    const { request, text } = data;
    const reply = (response: CountResponse) => self.postMessage(response);
    try {
        const tokenizer = TOKENIZERS.find((entry) => entry.id === data.tokenizer);
        if (!tokenizer) throw new Error('Unknown tokenizer.');
        let codec = codecs.get(tokenizer.id);
        if (!codec) {
            codec = load(tokenizer);
            codecs.set(tokenizer.id, codec);
            // A load that failed is tried again on the next request.
            codec.catch(() => codecs.delete(tokenizer.id));
        }
        const { encode, decode } = await codec;
        const ids = encode(text);
        reply({ request, count: ids.length, segments: toSegments(ids, decode, HIGHLIGHT_LIMIT) });
    } catch (error) {
        reply({ request, error: error instanceof Error ? error.message : String(error) });
    }
};
