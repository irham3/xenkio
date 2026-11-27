// Run: npx jiti src/features/slug-generator/lib/slugify.selfcheck.ts
import assert from 'node:assert/strict';
import { generateSlug } from './slugify';

const slug = (text: string, max = 0) => generateSlug(text, 'hyphen', max, true);

assert.equal(slug("  Crème Brûlée: Straße/Øl_đ Łódź's ﬁle  "), 'creme-brulee-strasse-ol-d-lodzs-file');
assert.equal(slug('İstanbul'), 'istanbul');
assert.equal(slug('Привет, мой мир!'), 'привет-мой-мир');
assert.equal(slug('हिन्दी が 한글'), 'हिन्दी-が-한글');
assert.equal(slug('I ❤️ 𝔘nicode'), 'i-unicode');
assert.equal(slug('hello world', 6), 'hello');
assert.equal(slug('ab 𠮷𠮷', 4), 'ab');
assert.equal(generateSlug('A.b c', 'dot', 0, false), 'A.b.c');
assert.equal(slug('!!!'), '');

console.log('slugify ok');
