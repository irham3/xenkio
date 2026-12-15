import { describe, expect, it } from 'vitest';
import { muxArgs, videoOutput } from './video';

describe('videoOutput', () => {
    it('keeps WebM with 48 kHz Opus and falls back to MP4 with AAC', () => {
        expect(videoOutput('clip.WEBM')).toMatchObject({ ext: 'webm' });
        expect(videoOutput('clip.webm').audio).toEqual(expect.arrayContaining(['opus', '48000']));
        expect(videoOutput('clip.avi')).toMatchObject({ ext: 'mp4', mime: 'video/mp4' });
        expect(videoOutput('clip.mov').audio).toContain('aac');
    });
});

describe('muxArgs', () => {
    it('copies the picture and takes the sound from the second input', () => {
        const args = muxArgs('/in/video.mp4', ['-f', 'f32le', '-i', 'raw'], videoOutput('a.mp4'), 'out.mp4');
        expect(args.join(' ')).toContain('-map 0:v:0 -map 1:a:0 -c:v copy -c:a aac');
        expect(args.at(-1)).toBe('out.mp4');
    });

    it('re-encodes to MP4 and holds the last frame while the echo fades', () => {
        const output = videoOutput('a.webm', true);
        expect(output.ext).toBe('mp4');
        const args = muxArgs('in.webm', [], output, 'out.mp4', 6).join(' ');
        expect(args).toContain('tpad=stop_mode=clone:stop_duration=6.00');
        expect(args).toContain('-c:v libx264');
    });
});
