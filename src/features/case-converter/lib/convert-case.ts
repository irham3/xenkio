export type CaseType =
    | 'uppercase'
    | 'lowercase'
    | 'title'
    | 'sentence'
    | 'camel'
    | 'pascal'
    | 'snake'
    | 'kebab'
    | 'constant'
    | 'dot'
    | 'path'
    | 'alternating'
    | 'inverse';

function splitIntoWords(line: string): string[] {
    const spaced = line
        .replace(/['’]/g, '')
        .replace(/(\p{Ll})(\p{Lu})/gu, '$1 $2')
        .replace(/(\p{N})(\p{Lu}\p{Ll})/gu, '$1 $2')
        .replace(/(\p{Lu})(\p{Lu}\p{Ll})/gu, '$1 $2');
    return spaced.match(/[\p{L}\p{N}][\p{L}\p{M}\p{N}]*/gu) ?? [];
}

// A sentence ends at punctuation followed by a space, at CJK punctuation or at a blank line.
const SENTENCE_PARTS = /([.!?…]+["'”’)\]]*)|([。！？]|\n[^\S\n]*\n)|(\p{L})|[^\s"'“‘([]/gu;

function sentenceCase(text: string): string {
    const lowered = text.toLowerCase();
    let atStart = true;
    return lowered.replace(
        SENTENCE_PARTS,
        (
            match: string,
            stop: string | undefined,
            hardStop: string | undefined,
            letter: string | undefined,
            offset: number,
        ) => {
            const capitalizeThis = atStart && letter !== undefined;
            atStart =
                hardStop !== undefined || (stop !== undefined && /\s/.test(lowered.charAt(offset + match.length)));
            return capitalizeThis ? match.toUpperCase() : match;
        },
    );
}

function capitalize(word: string): string {
    const [first = '', ...rest] = word;
    return first.toUpperCase() + rest.join('').toLowerCase();
}

/** Identifier cases treat every line as its own name, so lists stay lists. */
function joinWords(text: string, separator: string, format: (word: string, index: number) => string): string {
    return text
        .split('\n')
        .map((line) => splitIntoWords(line).map(format).join(separator))
        .join('\n');
}

const lower = (word: string) => word.toLowerCase();

export function convertCase(text: string, caseType: CaseType): string {
    switch (caseType) {
        case 'uppercase':
            return text.toUpperCase();
        case 'lowercase':
            return text.toLowerCase();
        case 'title':
            return text
                .toLowerCase()
                .replace(
                    /(^|[\s\-—–])([^\p{L}\p{N}\s\-—–]*)(\p{L})/gu,
                    (_, start: string, punctuation: string, letter: string) =>
                        start + punctuation + letter.toUpperCase(),
                );
        case 'sentence':
            return sentenceCase(text);
        case 'camel':
            return joinWords(text, '', (word, index) => (index === 0 ? lower(word) : capitalize(word)));
        case 'pascal':
            return joinWords(text, '', capitalize);
        case 'snake':
            return joinWords(text, '_', lower);
        case 'kebab':
            return joinWords(text, '-', lower);
        case 'constant':
            return joinWords(text, '_', (word) => word.toUpperCase());
        case 'dot':
            return joinWords(text, '.', lower);
        case 'path':
            return joinWords(text, '/', lower);
        case 'alternating': {
            let letters = 0;
            return Array.from(text, (char) => {
                if (!/\p{L}/u.test(char)) return char;
                return letters++ % 2 === 0 ? char.toLowerCase() : char.toUpperCase();
            }).join('');
        }
        case 'inverse':
            return Array.from(text, (char) =>
                char === char.toUpperCase() ? char.toLowerCase() : char.toUpperCase(),
            ).join('');
    }
}
