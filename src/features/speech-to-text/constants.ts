export const SUPPORTED_LANGUAGES = [
    { code: 'id-ID', name: 'Bahasa Indonesia', flag: '🇮🇩' },
    { code: 'en-US', name: 'English (US)', flag: '🇺🇸' },
    { code: 'en-GB', name: 'English (UK)', flag: '🇬🇧' },
    { code: 'ja-JP', name: 'Japanese', flag: '🇯🇵' },
    { code: 'ko-KR', name: 'Korean', flag: '🇰🇷' },
    { code: 'zh-CN', name: 'Chinese (Simplified)', flag: '🇨🇳' },
    { code: 'es-ES', name: 'Spanish', flag: '🇪🇸' },
    { code: 'fr-FR', name: 'French', flag: '🇫🇷' },
    { code: 'de-DE', name: 'German', flag: '🇩🇪' },
    { code: 'it-IT', name: 'Italian', flag: '🇮🇹' },
    { code: 'pt-BR', name: 'Portuguese (Brazil)', flag: '🇧🇷' },
    { code: 'ru-RU', name: 'Russian', flag: '🇷🇺' },
    { code: 'hi-IN', name: 'Hindi', flag: '🇮🇳' },
    { code: 'ar-SA', name: 'Arabic (Saudi Arabia)', flag: '🇸🇦' },
    { code: 'ms-MY', name: 'Malay', flag: '🇲🇾' },
    { code: 'th-TH', name: 'Thai', flag: '🇹🇭' },
    { code: 'vi-VN', name: 'Vietnamese', flag: '🇻🇳' },
    { code: 'tr-TR', name: 'Turkish', flag: '🇹🇷' },
    { code: 'nl-NL', name: 'Dutch', flag: '🇳🇱' },
    { code: 'pl-PL', name: 'Polish', flag: '🇵🇱' },
] as const;

export const DEFAULT_LANGUAGE = 'id-ID';

// Both are multilingual Whisper models that run fully on-device through transformers.js (WebGPU, WASM fallback).
// Base is small and quick but misses many words in languages with less training data, such as Indonesian.
// Small is the default: about three times larger and clearly more accurate; its download is 250 MB on CPU, 590 MB with WebGPU.
export const WHISPER_MODELS = {
    fast: {
        repo: 'onnx-community/whisper-base',
        label: 'Fast',
        detail: 'Whisper base, about 80 MB, misses more words',
    },
    accurate: {
        repo: 'onnx-community/whisper-small',
        label: 'Accurate',
        detail: 'Whisper small, 250 to 600 MB, recommended',
    },
} as const;
export type WhisperModelId = keyof typeof WHISPER_MODELS;
export const DEFAULT_WHISPER_MODEL: WhisperModelId = 'accurate';
export const isWhisperModelId = (value: string | null): value is WhisperModelId =>
    value !== null && value in WHISPER_MODELS;
export const WHISPER_MODEL_STORAGE_KEY = 'xenkio-stt-model';
export const WHISPER_SAMPLE_RATE = 16000;
