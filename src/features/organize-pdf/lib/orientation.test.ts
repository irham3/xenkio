import { describe, expect, it } from 'vitest';
import { TextRun, uprightRotation } from './orientation';

const run = (degrees: number, str = 'Quarterly report, page one'): TextRun => {
    const radians = (degrees * Math.PI) / 180;
    return { str, transform: [Math.cos(radians), Math.sin(radians), -Math.sin(radians), Math.cos(radians), 0, 0] };
};

describe('uprightRotation', () => {
    it('finds the turn that makes the text read left to right', () => {
        expect(uprightRotation([run(0), run(0)], 0)).toBe(0);
        expect(uprightRotation([run(90), run(90)], 0)).toBe(90);
        expect(uprightRotation([run(180)], 0)).toBe(180);
        // Text drawn sideways on a page the file already turns upright needs nothing more.
        expect(uprightRotation([run(90)], 90)).toBe(0);
    });

    it('gives no answer for too little text or mixed directions', () => {
        expect(uprightRotation([run(90, 'Fig. 3')], 0)).toBeUndefined();
        expect(uprightRotation([run(0), run(90)], 0)).toBeUndefined();
    });
});
