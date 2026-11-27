import assert from 'node:assert/strict';
import { UNIT_CATEGORIES } from '../constants.ts';
import { convertValue, formatResult, parseInputValue } from './convert.ts';

const getUnitById = (category, id) =>
    UNIT_CATEGORIES.find((c) => c.id === category).units.find((u) => u.id === id);

const convert = (category, value, from, to) =>
    formatResult(
        convertValue(value, getUnitById(category, from), getUnitById(category, to)),
    ).formatted;

for (const [category, value, from, to, expected] of [
    ['length', 1, 'mi', 'ft', '5,280'],
    ['weight', 1, 'lb', 'oz', '16'],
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
    ['temperature', -459.67, 'f', 'k', '0'],
    ['temperature', 100, 'c', 'r', '671.67'],
    ['time', 1, 'y', 'mo', '12'],
    ['length', 1, 'nm', 'km', '1e-12'],
    ['length', 0.1, 'm', 'm', '0.1'],
]) {
    assert.equal(convert(category, value, from, to), expected, `${value} ${from} to ${to}`);
}
for (const [text, expected] of [
    ['1,500.5', 1500.5], ['1,5', 1.5], ['0,500', 0.5], ['-.5', -0.5], ['2e3', 2000],
    ['-', null], ['1e', null], ['', null], ['0x10', null], ['Infinity', null], ['1e999', null],
]) {
    assert.equal(parseInputValue(text), expected, text);
}
console.log('convert ok');
