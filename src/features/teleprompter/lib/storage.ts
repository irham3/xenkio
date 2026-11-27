import { isRecord, readBoolean, readNumber, readOption, readString } from '@/features/timer/lib/parse';
import { createStoredValue } from '@/features/timer/lib/stored-value';
import type { TeleprompterConfig } from '../types';

export const FONT_SIZE = { min: 20, max: 120 };
export const SCROLL_SPEED = { min: 1, max: 10 };

const DEFAULT_CONFIG: TeleprompterConfig = {
    script: '',
    fontSize: 42,
    fontWeight: 'normal',
    fontFamily: 'sans',
    textColor: '#ffffff',
    backgroundColor: '#000000',
    scrollSpeed: 3,
    mirror: false,
    segmentType: 'smart',
    lineSpacing: 1.6,
};

// The displays append an alpha channel to these, so only #rrggbb is usable.
const readColor = (value: unknown, fallback: string) =>
    typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value) ? value : fallback;

function parseConfig(raw: unknown): TeleprompterConfig {
    if (!isRecord(raw)) return DEFAULT_CONFIG;
    const d = DEFAULT_CONFIG;
    return {
        script: readString(raw.script, d.script),
        fontSize: readNumber(raw.fontSize, d.fontSize, FONT_SIZE.min, FONT_SIZE.max),
        fontWeight: readOption(raw.fontWeight, ['normal', 'bold'], d.fontWeight),
        fontFamily: readOption(raw.fontFamily, ['sans', 'serif', 'mono'], d.fontFamily),
        textColor: readColor(raw.textColor, d.textColor),
        backgroundColor: readColor(raw.backgroundColor, d.backgroundColor),
        scrollSpeed: readNumber(raw.scrollSpeed, d.scrollSpeed, SCROLL_SPEED.min, SCROLL_SPEED.max),
        mirror: readBoolean(raw.mirror, d.mirror),
        segmentType: readOption(raw.segmentType, ['paragraph', 'sentence', 'line', 'smart'], d.segmentType),
        lineSpacing: readNumber(raw.lineSpacing, d.lineSpacing, 1, 3),
    };
}

export const configStore = createStoredValue('xenkio-teleprompter-config', DEFAULT_CONFIG, parseConfig);
