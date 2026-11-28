// Run: npx jiti src/features/line-numberer/lib/line-numbers.selfcheck.ts
import assert from 'node:assert/strict';
import { transformText, type LineNumberFormat } from './line-numbers';

const code = 'def f():\n    return 1\n\nid: 5\n';
const formats: LineNumberFormat[] = [
  'decimal-dot', 'decimal-paren', 'decimal-colon', 'bracketed', 'pipe',
  'padded-dot', 'upper-alpha', 'lower-alpha', 'upper-roman', 'lower-roman',
];
for (const format of formats) {
  const added = transformText(code, 'add', format).output;
  assert.equal(transformText(added, 'remove', format).output, code, format);
}

assert.equal(transformText('a\n\nb', 'add', 'decimal-dot', { startAt: 5, skipBlank: true }).output, '5. a\n\n6. b');
assert.equal(transformText('a', 'add', 'upper-alpha', { startAt: 0, skipBlank: false }).output, 'A. a');
assert.equal(transformText('  9  x\n 10      y', 'remove', 'decimal-dot').output, 'x\n    y');

const prose = 'Dr. Smith\nfor: x\n3.14 is pi\n10:30 meeting\n2024 was a year\nstd::cout';
assert.equal(transformText(prose, 'remove', 'decimal-dot').output, prose);

console.log('line-numbers ok');
