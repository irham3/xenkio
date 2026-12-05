import { describe, expect, it } from 'vitest';
import { UNIT_CATEGORIES } from '../constants';
import type { UnitCategory } from '../types';
import { convertValue, formatResult, parseInputValue } from './convert';

const unit = (category: UnitCategory, id: string) => {
    const found = UNIT_CATEGORIES.find((c) => c.id === category)?.units.find((u) => u.id === id);
    if (!found) throw new Error(`no unit ${id}`);
    return found;
};
const convert = (category: UnitCategory, value: number, from: string, to: string) =>
    formatResult(convertValue(value, unit(category, from), unit(category, to))).formatted;

describe('unit converter', () => {
    it.each<[UnitCategory, number, string, string, string]>([
        ['length', 1, 'mi', 'ft', '5,280'],
        ['length', 1, 'nmi', 'm', '1,852'],
        ['weight', 1, 'lb', 'oz', '16'],
        ['weight', 1, 'st', 'lb', '14'],
        ['weight', 1, 'us_ton', 'lb', '2,000'],
        ['volume', 1, 'gal_us', 'fl_oz', '128'],
        ['volume', 1, 'gal_imp', 'fl_oz_imp', '160'],
        ['volume', 1, 'ft3', 'l', '28.316846592'],
        ['area', 1, 'mi2', 'ac', '640'],
        ['speed', 36, 'kph', 'mps', '10'],
        ['pressure', 1, 'atm', 'torr', '760'],
        ['pressure', 1, 'atm', 'psi', '14.6959487755'],
        ['power', 1, 'hp', 'w', '745.699871582'],
        ['power', 1, 'ton_ref', 'btu_hr', '12,000'],
        ['data', 1, 'gb', 'mb', '1,000'],
        ['data', 1, 'gib', 'mib', '1,024'],
        ['temperature', -40, 'c', 'f', '-40'],
        ['temperature', 100, 'c', 'f', '212'],
        ['temperature', 0, 'c', 'k', '273.15'],
        ['temperature', -459.67, 'f', 'k', '0'],
        ['temperature', 100, 'c', 'r', '671.67'],
        ['time', 1, 'y', 'mo', '12'],
        ['length', 1, 'nm', 'km', '1e-12'],
        ['length', 0.1, 'm', 'm', '0.1'],
    ])('%s: %s %s to %s = %s', (category, value, from, to, expected) => {
        expect(convert(category, value, from, to)).toBe(expected);
    });

    it.each<[string, number | null]>([
        ['1,500.5', 1500.5],
        ['1,5', 1.5],
        ['0,500', 0.5],
        ['-.5', -0.5],
        ['2e3', 2000],
        ['-', null],
        ['1e', null],
        ['', null],
        ['0x10', null],
        ['Infinity', null],
        ['1e999', null],
    ])('parses "%s"', (text, expected) => {
        expect(parseInputValue(text)).toBe(expected);
    });
});
