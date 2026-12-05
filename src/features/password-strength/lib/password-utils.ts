import { WORD_LIST } from '../../password-generator/lib/word-list';

export interface PasswordStrength {
    score: number; // 0-4
    entropy: number;
    crackTime: string;
    crackTimeSeconds: number;
    feedback: {
        warning: string | null;
        suggestions: string[];
    };
    metrics: {
        length: number;
        hasLower: boolean;
        hasUpper: boolean;
        hasNumber: boolean;
        hasSymbol: boolean;
        isCommon: boolean;
    };
}

// Ordered roughly by popularity: the position is used as the number of guesses.
const COMMON_PASSWORDS = [
    '123456',
    'password',
    '123456789',
    '12345678',
    '12345',
    'qwerty',
    '1234567',
    '111111',
    '123123',
    '1234567890',
    '1234',
    'abc123',
    'password1',
    'iloveyou',
    'qwerty123',
    'admin',
    'welcome',
    'monkey',
    'dragon',
    'letmein',
    'login',
    'princess',
    'sunshine',
    'master',
    'football',
    'baseball',
    'superman',
    'batman',
    'shadow',
    'michael',
    'jennifer',
    'trustno1',
    'hello',
    'freedom',
    'whatever',
    'starwars',
    'passw0rd',
    'charlie',
    'donald',
    'love',
    'secret',
    'admin123',
    'password123',
    'qwertyuiop',
    '1q2w3e4r',
    '1qaz2wsx',
    'zaq12wsx',
    '000000',
    '654321',
    '666666',
    '121212',
    'changeme',
    'default',
    'root',
    'test',
    'guest',
];

const DICTIONARY = new Set(WORD_LIST);
const KEYBOARD_ROWS = ['qwertyuiop', 'asdfghjkl', 'zxcvbnm', '1234567890'];
const LEET: Record<string, string> = {
    '@': 'a',
    '4': 'a',
    '8': 'b',
    '3': 'e',
    '1': 'i',
    '!': 'i',
    '0': 'o',
    $: 's',
    '5': 's',
    '7': 't',
};
// Pattern search is quadratic; characters past this point are scored as random.
const ANALYSIS_LIMIT = 128;
// A fast offline attack against an unsalted or weakly hashed password.
const GUESSES_PER_SECOND = 1e12;

type Pattern = 'common' | 'word' | 'repeat' | 'sequence' | 'year';

const WARNINGS: Record<Pattern, string> = {
    common: 'Contains a very common password.',
    word: 'Contains dictionary words, which attackers try first.',
    repeat: 'Repeated characters or blocks are easy to guess.',
    sequence: 'Sequences such as abc, 123 or qwerty are easy to guess.',
    year: 'Years are easy to guess.',
};

interface Estimate {
    bits: number;
    patterns: Pattern[];
}

const unleet = (text: string) => Array.from(text, (c) => LEET[c] ?? c).join('');

const poolSize = (password: string) =>
    (/[a-z]/.test(password) ? 26 : 0) +
    (/[A-Z]/.test(password) ? 26 : 0) +
    (/\d/.test(password) ? 10 : 0) +
    (/[ -/:-@[-`{-~]/.test(password) ? 33 : 0) +
    (/[^ -~]/.test(password) ? 100 : 0);

const isSequence = (part: string) => {
    const codes = Array.from(part, (c) => c.charCodeAt(0));
    const step = codes[1] - codes[0];
    if (Math.abs(step) === 1 && codes.every((c, i) => i === 0 || c - codes[i - 1] === step)) return true;
    const reversed = [...part].reverse().join('');
    return KEYBOARD_ROWS.some((row) => row.includes(part) || row.includes(reversed));
};

/** Length of the smallest block that repeats to form the whole part, or 0. */
const repeatUnit = (chars: string[]) => {
    for (let unit = 1; unit <= chars.length / 2; unit++) {
        if (chars.length % unit === 0 && chars.every((c, i) => c === chars[i % unit])) return unit;
    }
    return 0;
};

const matchPattern = (chars: string[], pool: number): [number, Pattern] | null => {
    if (chars.length < 3) return null;
    const part = chars.join('');
    const lower = part.toLowerCase();
    // One extra bit each for capitals and for character substitutions.
    const variation = (lower === part ? 0 : 1) + (unleet(lower) === lower ? 0 : 1);

    for (const candidate of [lower, unleet(lower)]) {
        const rank = COMMON_PASSWORDS.indexOf(candidate);
        if (rank >= 0) return [Math.log2(rank + 2) + variation, 'common'];
    }
    if (DICTIONARY.has(lower) || DICTIONARY.has(unleet(lower))) {
        return [Math.log2(DICTIONARY.size) + variation, 'word'];
    }
    const unit = repeatUnit(chars);
    if (unit > 0) {
        const unitBits = estimate(chars.slice(0, unit), pool).bits;
        return [unitBits + Math.log2(chars.length / unit), 'repeat'];
    }
    if (isSequence(lower)) return [Math.log2(52) + Math.log2(chars.length), 'sequence'];
    if (/^(19|20)\d\d$/.test(part)) return [Math.log2(150), 'year'];
    return null;
};

/** Cheapest way to build the password out of random characters and guessable patterns. */
function estimate(chars: string[], pool: number): Estimate {
    const best: Estimate[] = [{ bits: 0, patterns: [] }];
    for (let end = 1; end <= chars.length; end++) {
        let choice: Estimate = {
            bits: best[end - 1].bits + Math.log2(pool),
            patterns: best[end - 1].patterns,
        };
        for (let start = 0; start <= end - 3; start++) {
            const match = matchPattern(chars.slice(start, end), pool);
            if (match && best[start].bits + match[0] < choice.bits) {
                choice = { bits: best[start].bits + match[0], patterns: [...best[start].patterns, match[1]] };
            }
        }
        best.push(choice);
    }
    return best[chars.length];
}

const scoreFor = (bits: number) => {
    if (bits < 28) return 0;
    if (bits < 36) return 1;
    if (bits < 60) return 2;
    return bits < 80 ? 3 : 4;
};

export function calculatePasswordStrength(password: string): PasswordStrength {
    const chars = Array.from(password);
    const length = chars.length;
    const hasLower = /\p{Ll}/u.test(password);
    const hasUpper = /\p{Lu}/u.test(password);
    const hasNumber = /\p{N}/u.test(password);
    const hasSymbol = /[^\p{L}\p{N}]/u.test(password);
    const isCommon = [password.toLowerCase(), unleet(password.toLowerCase())].some((candidate) =>
        COMMON_PASSWORDS.includes(candidate),
    );

    if (length === 0) {
        return {
            score: 0,
            entropy: 0,
            crackTime: 'Instantly',
            crackTimeSeconds: 0,
            feedback: { warning: null, suggestions: [] },
            metrics: { length, hasLower, hasUpper, hasNumber, hasSymbol, isCommon },
        };
    }

    const pool = poolSize(password);
    const analysed = estimate(chars.slice(0, ANALYSIS_LIMIT), pool);
    const bits = analysed.bits + Math.max(0, length - ANALYSIS_LIMIT) * Math.log2(pool);
    // On average the password is found halfway through the search space.
    const crackTimeSeconds = 2 ** Math.max(bits - 1, 0) / GUESSES_PER_SECOND;

    let score = scoreFor(bits);
    if (length < 8) score = Math.min(score, 1);
    if (isCommon) score = 0;

    let warning: string | null = null;
    if (isCommon) warning = 'This is a very common password.';
    else if (length < 8) warning = 'Your password is too short.';
    else if (score < 4 && analysed.patterns.length > 0) warning = WARNINGS[analysed.patterns[0]];

    const suggestions: string[] = [];
    if (score < 4) {
        if (length < 16) suggestions.push('Add more characters');
        if (analysed.patterns.length > 0) suggestions.push('Use random characters or several unrelated words');
        if (!hasLower || !hasUpper) suggestions.push('Mix uppercase and lowercase letters');
        if (!hasNumber) suggestions.push('Add numbers');
        if (!hasSymbol) suggestions.push('Add symbols');
    }

    return {
        score,
        entropy: Math.round(bits),
        crackTime: formatCrackTime(crackTimeSeconds),
        crackTimeSeconds,
        feedback: { warning, suggestions },
        metrics: { length, hasLower, hasUpper, hasNumber, hasSymbol, isCommon },
    };
}

function formatCrackTime(seconds: number): string {
    if (seconds < 1) return 'Instantly';
    if (seconds < 60) return 'Less than a minute';
    if (seconds < 3600) return `${Math.round(seconds / 60)} minutes`;
    if (seconds < 86400) return `${Math.round(seconds / 3600)} hours`;
    if (seconds < 2592000) return `${Math.round(seconds / 86400)} days`;
    if (seconds < 31536000) return `${Math.round(seconds / 2592000)} months`;
    if (seconds < 3153600000) return `${Math.round(seconds / 31536000)} years`;
    return 'Centuries';
}
