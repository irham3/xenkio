import { expect, it } from 'vitest';
import { usablePrediction } from './prediction';

it('rejects a blackened prediction over a visible eye while allowing a dark source', () => {
    const side = 8;
    const eyes = [{ x: 0.5, y: 0.5 }];
    const source = new Float32Array(side * side * 3).fill(0.4);
    const output = source.slice();
    expect(usablePrediction(source, output, side, side, eyes)).toBe(true);
    for (let plane = 0; plane < 3; plane++) {
        for (let y = 3; y <= 5; y++) {
            output.fill(0.02, plane * side * side + y * side + 3, plane * side * side + y * side + 6);
        }
    }
    expect(usablePrediction(source, output, side, side, eyes)).toBe(false);
    expect(usablePrediction(output, output, side, side, eyes)).toBe(true);
    output[0] = NaN;
    expect(usablePrediction(source, output, side, side, eyes)).toBe(false);
});
