import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { FFMPEG_CORE_VERSION, MUSIC_ORT_VERSION, ORT_VERSION, TRANSFORMERS_VERSION } from './catalog';
import { APP_CACHE, ENGINE_CACHE } from './shelf';

const read = (path: string) => readFileSync(path, 'utf8');
const manifest = (name: string): { version: string; dependencies?: Record<string, string> } =>
    JSON.parse(read(`node_modules/${name}/package.json`));

describe('download catalogue', () => {
    it('names the engine versions the installed packages ask for', () => {
        const transformers = manifest('@huggingface/transformers');
        expect(TRANSFORMERS_VERSION).toBe(transformers.version);
        expect(ORT_VERSION).toBe(transformers.dependencies?.['onnxruntime-web']);
        expect(MUSIC_ORT_VERSION).toBe(manifest('onnxruntime-web-next').version);
        expect(read('node_modules/@ffmpeg/ffmpeg/dist/esm/const.js')).toContain(FFMPEG_CORE_VERSION);
    });

    it('saves into the caches the service worker reads', () => {
        const worker = read('public/sw.js');
        expect(worker).toContain(`'${APP_CACHE}'`);
        expect(worker).toContain(`'${ENGINE_CACHE}'`);
    });
});
