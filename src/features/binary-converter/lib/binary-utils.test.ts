import { describe, it } from 'vitest';
import assert from 'node:assert/strict';
import { decodeBinaryToText, encodeTextToBinary } from './binary-utils';

describe('binary-converter', () => {
    it('behaves as specified', () => {
        const text = '﻿Hi é 漢 👨‍👩‍👧\n';
        for (const separator of ['space', 'dash', 'none'] as const) {
            assert.equal(decodeBinaryToText(encodeTextToBinary(text, separator).output).output, text, separator);
        }
        assert.equal(encodeTextToBinary('A', 'space').output, '01000001');
        assert.equal(decodeBinaryToText('0100100001101001\n01001000-01101001').output, 'HiHi');
        assert.ok(decodeBinaryToText('1000001').error);
        assert.ok(decodeBinaryToText('0100000x').error);
        assert.ok(decodeBinaryToText('11111111').error);
    });
});
