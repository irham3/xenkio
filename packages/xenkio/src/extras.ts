import { homedir } from 'node:os';
import { join } from 'node:path';

type Transformers = typeof import('@huggingface/transformers');

/** Loads a package that is only needed for some tools, so nobody has to install it for the others. */
async function loadExtra<Module>(name: string, load: () => Promise<Module>): Promise<Module> {
    try {
        return await load();
    } catch (error) {
        const isMissing = error instanceof Error && 'code' in error && error.code === 'ERR_MODULE_NOT_FOUND';
        if (!isMissing) throw error;
        throw new Error(
            `This needs the ${name} package. Add it with "npm install ${name}", or run "npx -p xenkio -p ${name} xenkio ...".`,
            { cause: error },
        );
    }
}

export const loadSharp = async () => (await loadExtra('sharp', () => import('sharp'))).default;

export const loadTransformers = (): Promise<Transformers> =>
    loadExtra('@huggingface/transformers', () => import('@huggingface/transformers'));

/** How every model runs: on the processor, in its 8-bit form, and downloaded once per person. */
export const MODEL_OPTIONS = {
    device: 'cpu',
    dtype: 'q8',
    cache_dir: join(homedir(), '.cache', 'xenkio'),
    // At its default level the runtime prints routine notes as errors.
    session_options: { logSeverityLevel: 3 },
} as const;

/** Runs `load` once. A failed load is tried again the next time. */
export function once<Key, Value>(load: (key: Key) => Promise<Value>): (key: Key) => Promise<Value> {
    const loaded = new Map<Key, Promise<Value>>();
    return (key) => {
        let value = loaded.get(key);
        if (!value) {
            value = load(key);
            loaded.set(key, value);
            value.catch(() => loaded.delete(key));
        }
        return value;
    };
}
