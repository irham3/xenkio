import { randomInt } from '@/features/password-generator/lib/random';
import { WORD_LIST } from '@/features/password-generator/lib/word-list';

/** About 63 random bits, on top of age's slow scrypt key derivation. */
const WORDS = 6;

export const wordPassphrase = () =>
    Array.from({ length: WORDS }, () => WORD_LIST[randomInt(WORD_LIST.length)]).join('-');
