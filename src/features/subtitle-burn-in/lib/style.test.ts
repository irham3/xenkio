import { describe, expect, it } from 'vitest';
import { DEFAULT_STYLE, toAss } from './style';

describe('toAss', () => {
    it('sizes text to the video, times events and keeps typed text from becoming override tags', () => {
        const ass = toAss([{ start: 1.234, end: 62.5, text: 'a {\\b1} b\nc' }], DEFAULT_STYLE, 1920, 1080, 'id');
        expect(ass).toContain('PlayResY: 1080');
        expect(ass).toMatch(/Style: Default,Xenkio Captions,54,&H00FFFFFF,/);
        expect(ass).toContain('Dialogue: 0,0:00:01.23,0:01:02.50,Default,,0,0,0,,a (/b1) b\\Nc');
    });

    it('splits big-word captions and puts them in upper case', () => {
        const ass = toAss(
            [{ start: 0, end: 2, text: 'saya ingin pergi ke pasar' }],
            { ...DEFAULT_STYLE, look: 'words' },
            1080,
            1920,
            'id',
        );
        expect(ass.match(/^Dialogue:/gm)).toHaveLength(2);
        expect(ass).toContain(',SAYA INGIN PERGI');
    });
});
