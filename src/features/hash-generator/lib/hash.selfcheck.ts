// Run: npx jiti src/features/hash-generator/lib/hash.selfcheck.ts
import assert from 'node:assert/strict';
import { createHmac, createHash } from 'node:crypto';
import { generateHash, verifyHash } from './hash-utils';
import { generateHmac, matchesSignature } from '../../hmac-generator/lib/hmac-utils';

const main = async () => {
  const text = 'héllo 👋';
  for (const [algorithm, name] of [['MD5', 'md5'], ['SHA256', 'sha256'], ['SHA3_256', 'sha3-256']] as const) {
    const { hash } = await generateHash({ algorithm, text });
    assert.equal(hash, createHash(name).update(text).digest('hex'));
    assert.ok(await verifyHash(text, ` ${hash.toUpperCase()} `, algorithm));
  }
  for (const algorithm of ['BCRYPT', 'ARGON2'] as const) {
    const { hash } = await generateHash({ algorithm, text, cost: 4, memory: 1024 });
    assert.ok(await verifyHash(text, hash, algorithm));
    assert.equal(await verifyHash('wrong', hash, algorithm), false);
  }

  const key = Buffer.from('00ff10', 'hex');
  const { signature } = await generateHmac(text, '00ff10', 'SHA256', 'Hex', 'Hex');
  assert.equal(signature, createHmac('sha256', key).update(text).digest('hex'));
  assert.ok(matchesSignature(signature, `sha256=${signature.toUpperCase()}`, 'Hex'));
  assert.equal((await generateHmac('m', '', 'SHA1')).signature, createHmac('sha1', '').update('m').digest('hex'));
  assert.ok((await generateHmac('m', 'zz', 'SHA1', 'Hex', 'Hex')).error);

  console.log('hash and HMAC self-check passed');
};

void main();
