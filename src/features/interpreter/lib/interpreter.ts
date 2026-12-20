import { LANGUAGES, M2M100, modelsFor, type Language, type TranslationModel } from '@/features/translator/models';

export type Side = 'a' | 'b';

export interface Turn {
    id: number;
    side: Side;
    from: Language;
    to: Language;
    heard: string;
    translated: string;
}

/** The model for one direction: the small Opus-MT model of that pair where there is one, else M2M100. */
export const translationModel = (from: Language, to: Language): TranslationModel => modelsFor(from, to)[0] ?? M2M100;

/** Every download a conversation between the two languages needs, both ways, without repeats. */
export const translationDownloads = (a: Language, b: Language): string[] => [
    ...new Set([translationModel(a, b).downloadId, translationModel(b, a).downloadId]),
];

/** An on-device voice for the language. Online voices are left out: they would send the text to a server. */
export const voiceFor = <V extends Pick<SpeechSynthesisVoice, 'lang' | 'localService'>>(
    voices: readonly V[],
    language: Language,
): V | null =>
    voices.find((voice) => voice.localService && voice.lang.toLowerCase().split(/[-_]/)[0] === language) ?? null;

/** Longest a turn records before it stops by itself: long speech is better split into turns. */
export const MAX_TURN_SECONDS = 60;

export const isLanguage = (value: string): value is Language => value in LANGUAGES;

/** The conversation as plain text, for copying. */
export const conversationText = (turns: Turn[]): string =>
    turns
        .map((turn) => `${LANGUAGES[turn.from]}: ${turn.heard}\n${LANGUAGES[turn.to]}: ${turn.translated}`)
        .join('\n\n');
