import { describe, expect, it } from 'vitest';
import { SAMPLE_RATE } from './audio';
import { parseOutline } from './notes';
import { localModels, readReply } from './ollama';
import { Segmenter, type Utterance } from './segmenter';
import { clusterVoices } from './speakers';

describe('meeting notes', () => {
    it('splits speech at pauses and ignores clicks', () => {
        const found: Utterance[] = [];
        const segmenter = new Segmenter((u) => found.push(u));
        const tone = (seconds: number, level: number) =>
            new Float32Array(Math.round(seconds * SAMPLE_RATE)).map((_, i) => (i % 2 ? level : -level));
        for (const part of [tone(1, 0.2), tone(1, 0), tone(0.05, 0.2), tone(1, 0), tone(2, 0.2)]) segmenter.push(part);
        segmenter.flush();
        expect(found.map((u) => Math.round(u.end - u.start))).toEqual([2, 2]);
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
    });

    it('offers only Ollama models that run here and joins a streamed reply', async () => {
        const tags = [{ name: 'gemma3:12b' }, { name: 'embeddinggemma' }, { name: 'gpt-oss:120b-cloud' }];
        expect(localModels([...tags, { name: 'far', remote_host: 'https://ollama.com' }])).toEqual(['gemma3:12b']);
        const body = new Response('{"message":{"content":"## Ring"}}\n{"message":{"content":"kasan"}}\n').body!;
        expect(await readReply(body, () => undefined)).toBe('## Ringkasan');
    });
});
