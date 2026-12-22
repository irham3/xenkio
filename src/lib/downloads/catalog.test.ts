import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { getTool } from '@/data/tools';
import { idsOf, readiness, TOOL_DOWNLOADS } from './by-tool';
import { DOWNLOADS, FFMPEG_CORE_VERSION, MUSIC_ORT_VERSION, ORT_VERSION, TRANSFORMERS_VERSION } from './catalog';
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

    it('lists every download under a tool that exists', () => {
        const tools = TOOL_DOWNLOADS.flatMap((group) => group.tools);
        tools.forEach((tool) => expect(() => getTool(tool.slug)).not.toThrow());
        const listed = [...new Set(tools.flatMap(idsOf))].sort();
        const separate = DOWNLOADS.map((item) => item.id).filter((id) => id !== 'app');
        expect(listed).toEqual(separate.sort());
    });

    it('asks only for the least a tool still needs', () => {
        const item = (status: 'saved' | 'missing', size: number) => ({ status, size });
        const tool = {
            slug: 'any',
            needs: [
                { role: 'needed' as const, ids: ['engine'] },
                { role: 'choose' as const, ids: ['small', 'large'] },
                { role: 'optional' as const, ids: ['extra'] },
            ],
        };
        const items = {
            engine: item('missing', 10),
            small: item('missing', 5),
            large: item('missing', 50),
            extra: item('missing', 3),
        };
        expect(readiness(tool, items)).toEqual({ state: 'missing', bytes: 15, from: true, optional: false });
        const saved = { ...items, engine: item('saved', 10), large: item('saved', 50) };
        expect(readiness(tool, saved)).toEqual({ state: 'ready' });
    });
});
