export type ActionId = 'professional' | 'casual' | 'polite' | 'social' | 'fix' | 'summary' | 'points';

export interface Action {
    id: ActionId;
    label: string;
    hint: string;
    /** What the model is asked to do, in one or two sentences. */
    instruction: string;
    /** The most tokens it may write; null scales with the text. */
    maxTokens: number | null;
    /**
     * Above 1 pushes the model away from words it has already used. A fix must keep the words of the text; a new
     * tone needs a little push or a small model copies the text back unchanged.
     */
    repetitionPenalty: number;
}

export const ACTIONS: Action[] = [
    {
        id: 'professional',
        label: 'Professional',
        hint: 'Clear and businesslike, for work',
        instruction: 'Rewrite the text in a professional, clear tone that suits a work email or message.',
        maxTokens: null,
        repetitionPenalty: 1.1,
    },
    {
        id: 'casual',
        label: 'Casual',
        hint: 'Relaxed, as to a friend',
        instruction: 'Rewrite the text in a relaxed, friendly tone, as if writing to a friend.',
        maxTokens: null,
        repetitionPenalty: 1.1,
    },
    {
        id: 'polite',
        label: 'Polite',
        hint: 'Softer and more respectful',
        instruction: 'Rewrite the text so that it is polite and respectful. Soften demands into requests.',
        maxTokens: null,
        repetitionPenalty: 1.1,
    },
    {
        id: 'social',
        label: 'Social post',
        hint: 'Short and lively, with hashtags',
        instruction:
            'Rewrite the text as a short, lively social media post of at most three sentences, ending with up to two fitting hashtags.',
        maxTokens: 160,
        repetitionPenalty: 1.1,
    },
    {
        id: 'fix',
        label: 'Fix spelling and grammar',
        hint: 'Corrects mistakes, keeps your words',
        instruction:
            'Correct every spelling, grammar, capitalisation and punctuation mistake in the text, including missing apostrophes and lowercase sentence starts. Otherwise keep its words, tone and order.',
        maxTokens: null,
        repetitionPenalty: 1,
    },
    {
        id: 'summary',
        label: 'Summarise',
        hint: 'The gist in a few sentences',
        instruction:
            'Summarise the text in one or two sentences of at most 40 words in all. Keep only what matters most.',
        maxTokens: 220,
        repetitionPenalty: 1.15,
    },
    {
        id: 'points',
        label: 'Key points',
        hint: 'A short list of the main points',
        instruction:
            'List the main points of the text, one per line, each line starting with "- ". Use at most six lines.',
        maxTokens: 300,
        repetitionPenalty: 1.15,
    },
];

/** Longer texts take minutes on the smaller models and pass what they read well. */
export const MAX_TEXT = 3000;
