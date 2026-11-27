import assert from 'node:assert/strict';
import { evaluate, formatNumber } from './evaluate.ts';

const calc = (expression, unit = 'deg', ans) => formatNumber(evaluate(expression, unit, ans));

for (const [expression, expected] of [
    ['-2^2', '-4'], ['(-2)^2', '4'], ['2^3^2', '512'], ['2^-1', '0.5'],
    ['2+3*4', '14'], ['10-4-3', '3'], ['2(3)', '6'], ['(1+1)(2+1', '6'], ['2π', '6.2831853071796'],
    ['1/2π', '1.5707963267949'], ['50%', '0.5'], ['200+10%', '220'], ['200-10%', '180'],
    ['200*10%', '20'], ['10 mod 3', '1'], ['-3!', '-6'], ['5!', '120'], ['0.1+0.2', '0.3'],
    ['0.1+0.2-0.3', '0'], ['sin(180)', '0'], ['cos(90)', '0'], ['sin(30)', '0.5'],
    ['tan(45)', '1'], ['asin(0.5)', '30'], ['exp(1)-e', '0'], ['log2(8)', '3'],
    ['1.5E+20*2', '3E+20'], ['2E-7', '2E-7'], ['2e', '5.4365636569181'],
]) {
    assert.equal(calc(expression), expected, expression);
}
assert.equal(calc('sin(π)', 'rad'), '0');
assert.equal(calc('sin(1E-20)', 'rad'), '1E-20');
assert.equal(calc('Ans*2', 'deg', 21), '42');

for (const [expression, message] of [
    ['1/0', /divide by zero/], ['5 mod 0', /divide by zero/], ['tan(90)', /undefined/],
    ['2.5!', /whole number/], ['(-1)!', /whole number/], ['171!', /too large/],
    ['sqrt(-1)', /real number/], ['ln(0)', /undefined/], ['2)', /parentheses/],
    ['2+', /Incomplete/], ['1.2.3', /Syntax/], ['2 3', /Syntax/], ['7%3', /Syntax/],
    ['alert(1)', /Syntax/], ['sin 30', /parentheses/],
]) {
    assert.throws(() => calc(expression), message, expression);
}
console.log('evaluate ok');
