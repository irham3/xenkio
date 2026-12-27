import { expect, it } from 'vitest';
import { keepDrawing, tidyPlainBackdrop } from './keep-drawing';

const SIZE = 200;

/**
 * A box from 50 to 150 on white, drawn with a line that has a small break, and the opacity a photo model gives it:
 * the ink stays and the white inside goes.
 */
function picture(line: number, opacity: (inked: boolean) => number) {
    const data = new Uint8ClampedArray(SIZE * SIZE * 4).fill(255);
    for (let y = 0; y < SIZE; y++)
        for (let x = 0; x < SIZE; x++) {
            const inset = Math.min(x - 50, 150 - x, y - 50, 150 - y);
            const inked = inset >= 0 && inset < 3 && !(y < 60 && x > 98 && x < 102);
            const i = (y * SIZE + x) * 4;
            if (inked) data.fill(line, i, i + 3);
            data[i + 3] = opacity(inked);
        }
    return { data, width: SIZE, height: SIZE };
}
const opacityAt = ({ data }: { data: Uint8ClampedArray }, x: number, y: number) => data[(y * SIZE + x) * 4 + 3];

it('fills a white drawing on white paper through a small break in its outline', () => {
    const drawing = picture(20, (inked) => (inked ? 255 : 0));
    expect(keepDrawing(drawing)).toBe(true);
    expect(opacityAt(drawing, 100, 100)).toBe(255);
    expect(opacityAt(drawing, 20, 100)).toBe(0);
});

it('leaves alone what the model dropped on purpose', () => {
    const dropped = picture(20, () => 0);
    expect(keepDrawing(dropped)).toBe(false);
    expect(opacityAt(dropped, 100, 100)).toBe(0);
});

it('brings back a coloured part of a logo, clears trapped backdrop and leaves a grey shadow out', () => {
    const data = new Uint8ClampedArray(SIZE * SIZE * 4).fill(255);
    for (let y = 0; y < SIZE; y++)
        for (let x = 0; x < SIZE; x++) {
            const i = (y * SIZE + x) * 4;
            const inBox = y >= 50 && y < 150 && x >= 50 && x < 150;
            const inNotch = inBox && y < 60 && x >= 90 && x < 100;
            const isShadow = y >= 150 && y < 160 && x >= 50 && x < 150;
            if (inBox && !inNotch) data.set([40, 90, 200], i);
            if (isShadow) data.set([150, 150, 150], i);
            data[i + 3] = inBox && y < 110 ? 255 : 0;
        }
    const logo = { data, width: SIZE, height: SIZE };
    tidyPlainBackdrop(logo);
    expect(opacityAt(logo, 100, 130)).toBe(255);
    expect(opacityAt(logo, 95, 53)).toBe(0);
    expect(opacityAt(logo, 100, 156)).toBe(0);
});

/** A box from 30 to 170 on white, with one white shape in it. The model kept or dropped the whole shape. */
function boxWith(isWhite: (x: number, y: number) => boolean, colourAt: (y: number) => number[], keptWhite: boolean) {
    const data = new Uint8ClampedArray(SIZE * SIZE * 4).fill(255);
    for (let y = 0; y < SIZE; y++)
        for (let x = 0; x < SIZE; x++) {
            const i = (y * SIZE + x) * 4;
            const isBox = x >= 30 && x < 170 && y >= 30 && y < 170;
            if (isBox && !isWhite(x, y)) data.set(colourAt(y), i);
            data[i + 3] = isBox && (keptWhite || !isWhite(x, y)) ? 255 : 0;
        }
    return { data, width: SIZE, height: SIZE };
}
const orange = () => [220, 120, 20];
const isEye = (x: number, y: number) => Math.hypot(x - 100, y - 100) < 8;

it('clears backdrop shut in between touching parts', () => {
    const fruit = boxWith((x, y) => y >= 100 && y < 108 && x >= 60 && x < 60 + (y - 100), orange, true);
    tidyPlainBackdrop(fruit);
    expect(opacityAt(fruit, 61, 105)).toBeLessThan(60);
});

it('opens a hole in a flat logo and keeps a highlight on a shaded surface, whatever the model did', () => {
    for (const keptWhite of [true, false]) {
        const logo = boxWith(isEye, orange, keptWhite);
        const nose = boxWith(isEye, (y) => [y, y, y], keptWhite);
        tidyPlainBackdrop(logo);
        tidyPlainBackdrop(nose);
        expect(opacityAt(logo, 100, 100)).toBe(0);
        expect(opacityAt(nose, 100, 100)).toBe(255);
    }
});

it('brings back an off-white area that the model took for the white backdrop', () => {
    const isBelly = (x: number, y: number) => Math.hypot(x - 100, y - 100) < 40;
    const penguin = boxWith(isBelly, () => [20, 20, 20], false);
    for (let i = 0; i < SIZE * SIZE; i++)
        if (isBelly(i % SIZE, Math.floor(i / SIZE))) penguin.data.set([251, 251, 251], i * 4);
    tidyPlainBackdrop(penguin);
    expect(opacityAt(penguin, 100, 100)).toBe(255);
    expect(opacityAt(penguin, 10, 10)).toBe(0);
});
