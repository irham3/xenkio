import { describe, expect, it } from 'vitest';
import { M2M100 } from '@/features/translator/models';
import { translationDownloads, translationModel, voiceFor } from './interpreter';

describe('translationModel', () => {
    it('prefers the Opus-MT model of the pair and falls back to M2M100', () => {
        expect(translationModel('id', 'en').repo).toContain('opus-mt');
        expect(translationModel('id', 'ja')).toBe(M2M100);
    });

    it('lists M2M100 once when it serves both directions', () => {
        expect(translationDownloads('id', 'ja')).toEqual([M2M100.downloadId]);
    });
});

describe('voiceFor', () => {
    const voice = (lang: string, localService: boolean) => ({ lang, localService });

    it('picks an on-device voice of the language and never an online one', () => {
        const local = voice('id-ID', true);
        expect(voiceFor([voice('en-US', true), voice('id-ID', false), local], 'id')).toBe(local);
        expect(voiceFor([voice('ja-JP', false)], 'ja')).toBeNull();
    });
});
