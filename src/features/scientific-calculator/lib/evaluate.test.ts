import { describe, expect, it } from 'vitest';
import { evaluate, formatNumber, type AngleUnit } from './evaluate';

const calc = (expression: string, unit: AngleUnit = 'deg', ans?: number) =>
    formatNumber(evaluate(expression, unit, ans));

describe('evaluate', () => {
    it.each([
        ['-2^2', '-4'],
        ['(-2)^2', '4'],
        ['2^3^2', '512'],
        ['2^-1', '0.5'],
        ['2+3*4', '14'],
        ['10-4-3', '3'],
        ['2(3)', '6'],
        ['(1+1)(2+1', '6'],
        ['2π', '6.2831853071796'],
        ['1/2π', '1.5707963267949'],
        ['50%', '0.5'],
        ['200+10%', '220'],
        ['200-10%', '180'],
        ['200*10%', '20'],
        ['10 mod 3', '1'],
        ['-3!', '-6'],
        ['5!', '120'],
        ['0.1+0.2', '0.3'],
        ['0.1+0.2-0.3', '0'],
        ['sin(180)', '0'],
        ['cos(90)', '0'],
        ['sin(30)', '0.5'],
        ['tan(45)', '1'],
        ['asin(0.5)', '30'],
        ['exp(1)-e', '0'],
        ['log2(8)', '3'],
        ['log(1000)', '3'],
        ['ln(e)', '1'],
        ['sqrt(144)', '12'],
        ['cbrt(27)', '3'],
        ['170!', '7.257415615308E+306'],
        ['1.5E+20*2', '3E+20'],
        ['2E-7', '2E-7'],
        ['2e', '5.4365636569181'],
        ['6÷3×2−1', '3'],
    ])('%s = %s', (expression, expected) => {
        expect(calc(expression)).toBe(expected);
    });

    it('handles radians and Ans', () => {
        expect(calc('sin(π)', 'rad')).toBe('0');
        expect(calc('sin(1E-20)', 'rad')).toBe('1E-20');
        expect(calc('Ans*2', 'deg', 21)).toBe('42');
    });

    it.each([
        ['1/0', /divide by zero/],
        ['5 mod 0', /divide by zero/],
        ['tan(90)', /undefined/],
        ['2.5!', /whole number/],
        ['(-1)!', /whole number/],
        ['171!', /too large/],
        ['sqrt(-1)', /real number/],
        ['ln(0)', /undefined/],
        ['2)', /parentheses/],
        ['2+', /Incomplete/],
        ['1.2.3', /Syntax/],
        ['2 3', /Syntax/],
        ['7%3', /Syntax/],
        ['alert(1)', /Syntax/],
        ['sin 30', /parentheses/],
        ['10^400', /too large/],
    ])('rejects %s', (expression, message) => {
        expect(() => calc(expression)).toThrow(message);
    });
});
