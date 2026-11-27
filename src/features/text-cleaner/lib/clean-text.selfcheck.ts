// Run: npx jiti src/features/text-cleaner/lib/clean-text.selfcheck.ts
import assert from 'node:assert/strict';
import { cleanText, type CleaningOptions } from './clean-text';

const all: CleaningOptions = {
  trimLines: true,
  multipleSpaces: true,
  blankLines: false,
  duplicateLines: true,
  trailingNewlines: true,
  tabs: true,
};

assert.equal(cleanText(' a   b\r\n a   b \r\nc\r\n\r\n  \r\n', all), 'a b\nc');
assert.equal(cleanText(`${'\n'.repeat(200_000)}x`, all), '\nx');

console.log('clean-text ok');
