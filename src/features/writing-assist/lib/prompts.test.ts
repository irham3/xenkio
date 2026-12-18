import { describe, expect, it } from 'vitest';
import { ACTIONS } from '../constants';
import { buildPrompt, cleanReply, guessLanguage, tokenBudget } from './prompts';

describe('guessLanguage', () => {
    it('tells Indonesian from English', () => {
        expect(guessLanguage('Saya tidak bisa datang ke rapat besok karena ada urusan keluarga.')).toBe('id');
        expect(guessLanguage('I will not be able to make the meeting, and that is on me.')).toBe('en');
    });

    it('does not guess from too few words', () => {
        expect(guessLanguage('Bonjour à tous')).toBeNull();
    });
});

describe('buildPrompt', () => {
    it('asks for the language of the text and ends with the text', () => {
        const prompt = buildPrompt(ACTIONS[0], '  Saya tidak bisa datang ke rapat besok.  ');
        expect(prompt).toContain('Indonesian');
        expect(prompt.endsWith('Text:\nSaya tidak bisa datang ke rapat besok.')).toBe(true);
    });
});

describe('tokenBudget', () => {
    it('scales a rewrite with the text and caps it', () => {
        expect(tokenBudget(ACTIONS[0], 'x'.repeat(250))).toBe(180);
        expect(tokenBudget(ACTIONS[0], 'x'.repeat(10_000))).toBe(1500);
    });
});

describe('cleanReply', () => {
    it('drops reasoning, a lead-in line and quotes around the reply', () => {
        expect(cleanReply('<think>hmm</think>Here is the polite version:\n\n"Could you send it today?"')).toBe(
            'Could you send it today?',
        );
        expect(cleanReply('Berikut versi yang lebih sopan:\nMohon kirimkan hari ini.')).toBe(
            'Mohon kirimkan hari ini.',
        );
    });

    it('keeps quotes that are part of the text', () => {
        expect(cleanReply('He said "yes" and "no".')).toBe('He said "yes" and "no".');
    });
});
