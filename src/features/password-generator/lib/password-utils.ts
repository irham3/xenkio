import { PasswordConfig, PasswordStrength, StrengthLevel } from '../types';
import { randomInt } from './random';
import { WORD_LIST } from './word-list';

const CHAR_SETS = {
    uppercase: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ',
    lowercase: 'abcdefghijklmnopqrstuvwxyz',
    numbers: '0123456789',
    symbols: '!@#$%^&*()_+~`|}{[]:;?><,./-=',
    ambiguous: 'Il1O0o|',
};

export function generatePassword(config: PasswordConfig): string {
    if (config.type === 'memorable') {
        return generateMemorablePassword(config);
    }
    return generateRandomPassword(config);
}

function generateMemorablePassword(config: PasswordConfig): string {
    const words: string[] = [];
    const listLength = WORD_LIST.length;

    for (let i = 0; i < config.wordCount; i++) {
        let word = WORD_LIST[randomInt(listLength)];

        if (config.capitalize) {
            word = word.charAt(0).toUpperCase() + word.slice(1);
        }

        words.push(word);
    }

    return words.join(config.separator);
}

function selectedSets(config: PasswordConfig): string[] {
    const sets: string[] = [];
    if (config.includeLowercase) sets.push(CHAR_SETS.lowercase);
    if (config.includeUppercase) sets.push(CHAR_SETS.uppercase);
    if (config.includeNumbers) sets.push(CHAR_SETS.numbers);
    if (config.includeSymbols) sets.push(CHAR_SETS.symbols);
    return config.excludeAmbiguous ? sets.map(removeAmbiguous) : sets;
}

function generateRandomPassword(config: PasswordConfig): string {
    const sets = selectedSets(config);
    const charset = sets.join('');
    if (charset === '') return '';

    // At least one character from each selected set, then fill from all of them.
    const chars = sets.map(getRandomChar);
    while (chars.length < config.length) {
        chars.push(getRandomChar(charset));
    }
    return shuffle(chars).join('');
}

function removeAmbiguous(chars: string): string {
    return chars
        .split('')
        .filter((c) => !CHAR_SETS.ambiguous.includes(c))
        .join('');
}

function getRandomChar(chars: string): string {
    return chars[randomInt(chars.length)];
}

function shuffle(items: string[]): string[] {
    for (let i = items.length - 1; i > 0; i--) {
        const j = randomInt(i + 1);
        [items[i], items[j]] = [items[j], items[i]];
    }
    return items;
}

/** Entropy of the generator settings, which is what an attacker who knows them has to search. */
export function calculateStrength(config: PasswordConfig): PasswordStrength {
    const pool = selectedSets(config).join('').length;
    const bits = Math.round(
        config.type === 'memorable'
            ? config.wordCount * Math.log2(WORD_LIST.length)
            : config.length * Math.log2(Math.max(pool, 1)),
    );
    const score = bits < 40 ? 1 : bits < 60 ? 2 : bits < 80 ? 3 : 4;
    const levels: StrengthLevel[] = ['weak', 'weak', 'fair', 'good', 'strong'];
    const advice = config.type === 'memorable' ? 'Add more words' : 'Increase the length';

    return {
        score,
        level: levels[score],
        bits,
        feedback: score < 3 ? [`${advice} for better security`] : [],
    };
}
