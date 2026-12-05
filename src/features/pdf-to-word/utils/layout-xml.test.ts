import { test } from 'vitest';
import assert from 'node:assert/strict';
import { groupLines, solveAlpha, whiteToAlpha, type TextItem } from './layout-xml';

const word = (text: string, x: number, base: number): TextItem => ({
    text,
    x,
    base,
    size: 10,
    w: 20,
    color: '000000',
    family: 'Arial',
    bold: false,
    italic: false,
});

test('groupLines joins neighbours on one baseline and splits distant ones', () => {
    const lines = groupLines([word('c', 100, 50), word('a', 10, 50), word('b', 32, 50), word('d', 10, 70)]);
    assert.deepEqual(
        lines.map((l) => l.map((i) => i.text)),
        [['a', 'b'], ['c'], ['d']],
    );
});

test('whiteToAlpha makes white transparent and keeps ink colour', () => {
    const out = whiteToAlpha(new Uint8ClampedArray([255, 255, 255, 255, 0, 0, 0, 255, 255, 128, 128, 255]));
    assert.equal(out[3], 0);
    assert.deepEqual([...out.slice(4, 8)], [0, 0, 0, 255]);
    assert.deepEqual([...out.slice(8, 12)], [255, 0, 0, 127]);
});

test('solveAlpha recovers transparent and opaque pixels from white and black renders', () => {
    const { rgba, seen, opaque } = solveAlpha(
        new Uint8ClampedArray([255, 255, 255, 255, 10, 20, 30, 255]),
        new Uint8ClampedArray([0, 0, 0, 255, 10, 20, 30, 255]),
    );
    assert.equal(rgba[3], 0);
    assert.deepEqual([...rgba.slice(4, 8)], [10, 20, 30, 255]);
    assert.equal(seen, true);
    assert.equal(opaque, false);
});
