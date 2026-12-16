import { describe, expect, it } from 'vitest';
import { parseExifDate, planNames, type Photo } from './rename';

const photo = (name: string, date: string | null, modified = new Date(2020, 0, 2, 3, 4, 5)): Photo => ({
    file: new File([], name, { lastModified: modified.getTime() }),
    taken: parseExifDate(date),
});

describe('planNames', () => {
    it('orders by capture date and never gives two photos the same name', () => {
        const photos = [
            photo('b.JPG', '2024:03:09 14:05:07'),
            photo('a.jpg', '2024:03:09 14:05:07'),
            photo('c.jpg', '2023:01:01 00:00:00'),
        ];
        expect(planNames(photos, '{YYYY}{MM}{DD}: trip', 'skip').map((row) => [row.file.name, row.name])).toEqual([
            ['c.jpg', '20230101- trip.jpg'],
            ['a.jpg', '20240309- trip.jpg'],
            ['b.JPG', '20240309- trip (2).JPG'],
        ]);
    });

    it('uses the file date or skips a photo without a capture date', () => {
        const photos = [photo('x.png', '0000:00:00 00:00:00')];
        expect(planNames(photos, '{YY}-{hh}{mm}{ss} {name} {n}', 'file-date')[0].name).toBe('20-030405 x 001.png');
        const mixed = [...photos, photo('y.png', '2024:01:01 00:00:00')];
        expect(planNames(mixed, '{name}', 'skip').map((row) => row.name)).toEqual(['y.png', null]);
    });
});
