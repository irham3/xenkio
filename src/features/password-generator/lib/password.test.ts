import { describe, it } from 'vitest';
import assert from 'node:assert/strict';
import { calculateStrength, generatePassword } from './password-utils';
import { randomInt } from './random';
import type { PasswordConfig } from '../types';
import { calculatePasswordStrength } from '../../password-strength/lib/password-utils';

describe('password-generator', () => {
    it('behaves as specified', () => {
        const config: PasswordConfig = {
            type: 'random',
            length: 8,
            includeUppercase: true,
            includeLowercase: true,
            includeNumbers: true,
            includeSymbols: true,
            excludeAmbiguous: true,
            wordCount: 4,
            separator: '-',
            capitalize: true,
        };

        for (let i = 0; i < 500; i++) {
            const password = generatePassword(config);
            assert.equal(password.length, 8);
            for (const set of [/[A-Z]/, /[a-z]/, /\d/, /[^A-Za-z0-9]/]) assert.match(password, set);
            assert.doesNotMatch(password, /[Il1O0o|]/);
            assert.ok(randomInt(3) < 3);
        }
        assert.equal(generatePassword({ ...config, type: 'memorable' }).split('-').length, 4);
        assert.equal(calculateStrength({ ...config, length: 20 }).level, 'strong');

        const score = (password: string) => calculatePasswordStrength(password).score;
        for (const weak of [
            'password',
            'P@ssw0rd',
            'aaaaaaaaaaaaaaaa',
            'abcdefgh12345678',
            'qwertyuiop',
            'abcabcabcabc',
        ]) {
            assert.ok(score(weak) <= 1, `${weak} scored ${score(weak)}`);
        }
        assert.equal(score('t7#Qm9!vLz2@xR4^bN8&'), 4);
        assert.equal(calculatePasswordStrength('😀😀😀').metrics.length, 3);
        calculatePasswordStrength('x7'.repeat(5000));
    });
});
