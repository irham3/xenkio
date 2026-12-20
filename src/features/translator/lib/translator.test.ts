import { describe, expect, it } from 'vitest';
import { parseSubtitles } from '@/features/subtitle-burn-in/lib/cues';
import { toSrt } from '@/features/speech-to-text/lib/subtitles';
import { modelsFor } from '../models';
import { cueTexts, fillPlan, planText, translatedCues } from './text';

describe('translator', () => {
    it('translates sentence by sentence and keeps the line breaks', () => {
        const plan = planText('Halo. Apa kabar?\n\nSampai besok.', 'id');

        expect(plan.sentences).toEqual(['Halo.', 'Apa kabar?', 'Sampai besok.']);
        expect(fillPlan(plan, ['Hi.', 'How are you?', 'See you.'])).toBe('Hi. How are you?\n\nSee you.');
    });

    it('keeps email addresses and long URLs out of translation and restores them verbatim', () => {
        const link = 'https://example.org/Report?id=' + 'a'.repeat(440);
        const plan = planText('Hubungi Test+qa@example.com atau buka ' + link + '.', 'id');
        expect(plan.sentences).toEqual(['Hubungi', 'atau buka']);
        expect(fillPlan(plan, ['Contact', 'or open'])).toBe('Contact Test+qa@example.com or open ' + link + '.');
    });

    it('keeps each caption at its time', () => {
        const cues = parseSubtitles('1\n00:00:01,500 --> 00:00:04,000\nSelamat\npagi\n');

        expect(cueTexts(cues)).toEqual(['Selamat pagi']);
        expect(toSrt(translatedCues(cues, ['Good morning']))).toContain('00:00:01,500 --> 00:00:04,000\nGood morning');
    });

    it('covers Indonesian and English both ways with a small model', () => {
        expect(modelsFor('id', 'en')[0].repo).toBe('Xenova/opus-mt-id-en');
        expect(modelsFor('en', 'id')[0].repo).toBe('Xenova/opus-mt-en-id');
        expect(modelsFor('id', 'fr').map((model) => model.multilingual)).toEqual([true]);
    });
});
