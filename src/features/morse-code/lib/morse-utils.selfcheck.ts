// Run: npx jiti src/features/morse-code/lib/morse-utils.selfcheck.ts
import assert from 'node:assert/strict';
import { CHAR_TO_MORSE, MORSE_TO_CHAR } from '../constants';
import { morseTones, processMorse } from './morse-utils';

const encode = (input: string) => processMorse({ mode: 'encode', input });
const decode = (input: string) => processMorse({ mode: 'decode', input });

assert.equal(Object.keys(MORSE_TO_CHAR).length, Object.keys(CHAR_TO_MORSE).length);
const text = `${Object.keys(CHAR_TO_MORSE).join('')} TWO WORDS\nNEXT LINE`;
assert.equal(decode(encode(text).output).output, text);
assert.equal(encode('é’').output, '. .----.');
assert.match(encode('a 你').warning ?? '', /你/);
assert.ok(encode('你').error);
assert.equal(decode('··· −−− ···   .').output, 'SOS E');
assert.equal(decode('........ .').output, '?E');
assert.ok(decode('abc').error);
assert.deepEqual(morseTones('.- . / .').map((tone) => tone.start), [0, 2, 8, 16]);

console.log('morse-utils ok');
