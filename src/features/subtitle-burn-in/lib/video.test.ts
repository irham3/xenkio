import { describe, expect, it } from 'vitest';
import { burnArgs, canBurnIn, trackArgs, trackOutput } from './video';

describe('caption video arguments', () => {
    it('burns with libass using the bundled font folder and keeps sound optional', () => {
        const args = burnArgs('/in/video.mov', 'subs.ass', 'out.mp4');
        expect(args).toContain('0:a:0?');
        expect(args[args.indexOf('-vf') + 1]).toBe(
            'subtitles=filename=subs.ass:fontsdir=/captions,scale=trunc(iw/2)*2:trunc(ih/2)*2',
        );
    });

    it('copies picture and sound into a container that takes a subtitle track', () => {
        expect(trackOutput('clip.MOV').ext).toBe('mp4');
        expect(trackOutput('clip.webm').ext).toBe('mkv');
        const args = trackArgs('in.webm', 's.srt', 'o.mkv', trackOutput('in.webm'), 'id-ID');
        expect(args.join(' ')).toContain('-c:v copy -c:a copy -c:s srt -metadata:s:s:0 language=ind');
    });

    it('offers burn-in only for scripts the caption font draws', () => {
        expect(canBurnIn('id-ID')).toBe(true);
        expect(canBurnIn('ja-JP')).toBe(false);
    });
});
