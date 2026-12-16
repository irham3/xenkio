import { afterEach, describe, expect, it, vi } from 'vitest';
import { builtinAvailability, createBuiltinWriter } from './builtin-ai';
import { createResampler, normalize, SAMPLE_RATE } from './audio';
import { parseOutline, visibleReply } from './notes';
import { localModels, readReply } from './ollama';
import { Segmenter, type Utterance } from './segmenter';
import { clusterVoices } from './speakers';
import { parseSettings } from '../hooks/use-meeting-settings';
import { groupWindows, spreadText, unheard } from './windows';
import { DOWNLOADS } from '@/lib/downloads/catalog';
import { requiredModels, speakerModel, speechModels, summaryModels } from './models';

const tone = (seconds: number, level: number) =>
    new Float32Array(Math.round(seconds * SAMPLE_RATE)).map((_, i) => (i % 2 ? level : -level));

describe('meeting notes', () => {
    it('splits speech at pauses and ignores clicks', () => {
        const found: Utterance[] = [];
        const segmenter = new Segmenter((u) => found.push(u));
        for (const part of [tone(1, 0.2), tone(1, 0), tone(0.05, 0.2), tone(1, 0), tone(2, 0.2)]) segmenter.push(part);
        segmenter.flush();
        expect(found.map((u) => Math.round(u.end - u.start))).toEqual([2, 2]);
    });

    it('hears a quiet speaker', () => {
        const found: Utterance[] = [];
        const segmenter = new Segmenter((u) => found.push(u));
        for (const part of [tone(1, 0), tone(2, 0.006), tone(1, 0)]) segmenter.push(part);
        expect(found).toHaveLength(1);
        expect(Math.max(...normalize(tone(1, 0.006)))).toBeGreaterThan(0.1);
    });

    it('stops taking a steady noise for speech', () => {
        const found: Utterance[] = [];
        const segmenter = new Segmenter((u) => found.push(u));
        segmenter.push(tone(1, 0));
        segmenter.push(tone(60, 0.01));
        expect(found.at(-1)?.end).toBeLessThan(20);
    });

    it('keeps every sample when resampling microphone blocks', () => {
        const resample = createResampler(48000);
        let length = 0;
        for (let i = 0; i < 375; i++) length += resample(new Float32Array(128)).length;
        expect(length).toBe(SAMPLE_RATE);
    });

    it('joins neighbouring sentences and gives each back its own words', () => {
        const segment = (id: number, start: number, end: number) =>
            ({ id, channel: 'mic', start, end, text: '', speaker: 'mic' }) as const;
        const windows = groupWindows([segment(0, 0, 2), segment(1, 2.5, 4), segment(2, 40, 42)]);
        expect(windows.map((w) => w.segments.length)).toEqual([2, 1]);
        expect(spreadText(windows[0], [{ start: 0, end: 4, text: ' Sudah siap? Sudah.' }])).toEqual([
            'Sudah siap?',
            'Sudah.',
        ]);
    });

    it('groups voices in the order they first speak', () => {
        const v = (x: number, y: number) => new Float32Array([x, y]);
        const voices = [v(0, 1), v(1, 0), v(0.1, 1), v(1, 0.1)];
        expect(clusterVoices(voices)).toEqual([0, 1, 0, 1]);
        expect(clusterVoices(voices, 1)).toEqual([0, 0, 0, 0]);
    });

    it('reads headings and nested bullets into a tree', () => {
        const tree = parseOutline('## Topics\n- **Login**\n  - done\n- Payments\n## Tasks\n- Budi: fix', 'Meeting');
        expect(tree.children.map((c) => c.text)).toEqual(['Topics', 'Tasks']);
        expect(tree.children[0].children[0]).toEqual({ text: 'Login', children: [{ text: 'done', children: [] }] });
        expect(parseOutline('**Topics**  \n- Login', 'Meeting').children[0].children[0].text).toBe('Login');
        expect(parseOutline('- *by Friday*', 'Meeting').children[0].text).toBe('by Friday');
    });

    it('offers only Ollama models that run here and joins a streamed reply', async () => {
        const tags = [{ name: 'gemma3:12b' }, { name: 'embeddinggemma' }, { name: 'gpt-oss:120b-cloud' }];
        expect(localModels([...tags, { name: 'far', remote_host: 'https://ollama.com' }])).toEqual(['gemma3:12b']);
        const body = new Response('{"message":{"content":"## Ring"}}\n{"message":{"content":"kasan"}}\n').body!;
        expect(await readReply(body, () => undefined)).toBe('## Ringkasan');
    });
});

describe('meeting models', () => {
    it('are all in the download catalogue, from the repository the engine loads', async () => {
        const gpu = { webgpu: true, f16: true };
        const options = [...speechModels(gpu), speakerModel(), ...summaryModels(gpu)];
        for (const { downloadId, spec } of options) {
            const files = await DOWNLOADS.find((item) => item.id === downloadId)?.files({
                gpu: true,
                f16: true,
                simd: true,
                relaxedSimd: true,
            });
            expect(files?.[0].url).toContain(`/${spec.repo}/`);
        }
    });

    it('asks only for the models a run loads, each once', () => {
        const [base, small] = speechModels({ webgpu: false, f16: false });
        const ids = (models: { downloadId: string }[]) => models.map((model) => model.downloadId);
        const run = { live: base, final: small, separateSpeakers: true };
        expect(ids(requiredModels(run, 'record'))).toEqual(['whisper-fast', 'whisper-accurate', 'voice']);
        expect(ids(requiredModels(run, 'file'))).toEqual(['whisper-accurate', 'voice']);
        expect(ids(requiredModels({ live: base, final: base, separateSpeakers: false }, 'record'))).toEqual([
            'whisper-fast',
        ]);
    });
});

describe('parseSettings', () => {
    const gpu = { webgpu: true, f16: true };

    it('starts Indonesian on the best speech model this device runs', () => {
        expect(parseSettings('{"language":"id-ID"}', gpu).final).toBe('large-v3-turbo');
        expect(parseSettings('{"language":"id-ID"}', { webgpu: false, f16: false }).final).toBe('small');
        expect(parseSettings('{"language":"en-US"}', gpu).final).toBe('small');
    });

    it('keeps a chosen model', () => {
        expect(parseSettings('{"language":"id-ID","final":"small"}', gpu).final).toBe('small');
    });
});

describe('unheard', () => {
    it('finds the sentences the model stopped before', () => {
        const segment = (id: number, start: number, end: number) =>
            ({ id, start, end, text: '', channel: 'mic', speaker: 'mic' }) as const;
        const [window] = groupWindows([segment(0, 10, 16), segment(1, 16, 30), segment(2, 31, 36)]);
        const chunks = [
            { start: 0, end: 6, text: ' Selamat pagi.' },
            { start: 6, end: 0, text: ' Sampai ke bank.' },
        ];
        expect(unheard(window, chunks).map((s) => s.id)).toEqual([1, 2]);
    });
});

describe('visibleReply', () => {
    it('drops "none" below a list with items, and keeps it alone', () => {
        expect(visibleReply('## Tugas\n- Kirim laporan\n- Tidak disebutkan')).toBe('## Tugas\n- Kirim laporan');
        expect(visibleReply('## Tugas\n- Tidak disebutkan')).toBe('## Tugas\n- Tidak disebutkan');
    });
    it('drops a doubled bullet mark', () => {
        expect(visibleReply('## Tugas\n- - Kirim laporan')).toBe('## Tugas\n- Kirim laporan');
    });
    it('hides reasoning, finished or not', () => {
        expect(visibleReply('<think>\nplan</think>\n\n## Topics')).toBe('## Topics');
        expect(visibleReply('<think>\nstill thinking')).toBe('');
    });
});

describe('Chrome built-in AI', () => {
    afterEach(() => {
        vi.unstubAllGlobals();
    });

    it('is unavailable without the browser API', async () => {
        expect(await builtinAvailability('en')).toBe('unavailable');
    });

    it('writes with a fresh copy of the session and returns the whole reply', async () => {
        const destroy = vi.fn();
        const reply = () =>
            new ReadableStream<string>({
                start(controller) {
                    controller.enqueue('## Summary\n');
                    controller.enqueue('Done.');
                    controller.close();
                },
            });
        const copy = { promptStreaming: reply, destroy };
        vi.stubGlobal('LanguageModel', { create: async () => ({ clone: async () => copy, destroy }) });
        const writer = await createBuiltinWriter('en');
        const tokens: string[] = [];

        expect(await writer.generate('prompt', 100, (text) => tokens.push(text))).toBe('## Summary\nDone.');
        expect(tokens).toHaveLength(2);
        expect(destroy).toHaveBeenCalledTimes(1);
    });
});
