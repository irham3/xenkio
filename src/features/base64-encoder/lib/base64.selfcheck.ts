// Run: npx jiti src/features/base64-encoder/lib/base64.selfcheck.ts
import assert from 'node:assert/strict';
import { decodeBase64, encodeBytes, processBase64 } from './base64-utils';

const text = 'héllo 👋 ?>~'.repeat(10_000);
const encoded = processBase64({ mode: 'encode', input: text, urlSafe: false }).output;
assert.equal(encoded, Buffer.from(text).toString('base64'));
const urlSafe = processBase64({ mode: 'encode', input: text, urlSafe: true }).output;
assert.equal(urlSafe, Buffer.from(text).toString('base64url'));
for (const input of [encoded, urlSafe, `data:text/plain;base64,${encoded}`, encoded.replace(/(.{76})/g, '$1\n')]) {
  assert.equal(processBase64({ mode: 'decode', input, urlSafe: false }).output, text);
}
assert.ok(processBase64({ mode: 'decode', input: '@@@', urlSafe: false }).error);
const binary = processBase64({ mode: 'decode', input: encodeBytes(new Uint8Array([255, 0, 254]), false), urlSafe: false });
assert.ok(binary.error);
assert.deepEqual([...(binary.file?.bytes ?? [])], [255, 0, 254]);
assert.equal(decodeBase64('data:image/png;base64,AA==').mimeType, 'image/png');

console.log('base64 self-check passed');
