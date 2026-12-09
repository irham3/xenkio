import { describe, expect, it } from 'vitest';
import { encodeArgs, loudnormApplyFilter, loudnormMeasureFilter, parseLoudnorm, speedFilter } from './ffmpeg-args';

const LOG = `[Parsed_loudnorm_0 @ 0x1]
{
	"input_i" : "-27.61",
	"input_tp" : "-4.47",
	"input_lra" : "18.06",
	"input_thresh" : "-39.20",
	"output_i" : "-16.58",
	"output_tp" : "-1.50",
	"output_lra" : "14.78",
	"output_thresh" : "-28.06",
	"normalization_type" : "dynamic",
	"target_offset" : "0.58"
}`;

describe('ffmpeg filter graph', () => {
    it('builds a pitch-keeping tempo filter inside 0.5 to 2', () => {
        expect(speedFilter(1.5)).toBe('atempo=1.5');
        expect(speedFilter(0.5)).toBe('atempo=0.5');
        expect(() => speedFilter(2.5)).toThrow(RangeError);
    });

    it('runs two-pass loudnorm from the measured values', () => {
        expect(loudnormMeasureFilter(-16)).toBe('loudnorm=I=-16:TP=-1.5:LRA=11:print_format=json');
        const measured = parseLoudnorm(LOG);
        expect(measured).not.toBeNull();
        expect(loudnormApplyFilter(-14, measured!)).toBe(
            'loudnorm=I=-14:TP=-1.5:LRA=11:measured_I=-27.61:measured_TP=-4.47:measured_LRA=18.06:' +
                'measured_thresh=-39.20:offset=0.58:linear=true:print_format=summary',
        );
    });

    it('gives up on silent or missing measurements', () => {
        expect(parseLoudnorm(LOG.replace('"-27.61"', '"-inf"'))).toBeNull();
        expect(parseLoudnorm('no json here')).toBeNull();
    });

    it('picks the encoder and resamples only where Opus needs it', () => {
        expect(encodeArgs('ogg', 96, 48000)).toEqual(['-c:a', 'opus', '-strict', '-2', '-b:a', '96k']);
        expect(encodeArgs('mp3', 192, 44100)).toEqual(['-c:a', 'libmp3lame', '-b:a', '192k']);
        expect(encodeArgs('ogg', 96, 44100)).toContain('48000');
        expect(encodeArgs('ogg', 96, 48000)).not.toContain('-ar');
    });
});
