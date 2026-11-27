import { isRecord, readBoolean, readColor, readNumber, readOption, readString } from '@/features/timer/lib/parse';
import type { RunningTextConfig } from '../types';
import { MIN_FLASH_INTERVAL_MS } from './motion';

export const STROBE_INTERVAL = { min: MIN_FLASH_INTERVAL_MS, max: 1000 };
export const SWAP_INTERVAL = { min: MIN_FLASH_INTERVAL_MS, max: 2000 };

export const DEFAULT_CONFIG: RunningTextConfig = {
    text: 'Running Text — Edit me!',
    textAlign: 'center',
    direction: 'left',
    speed: 5,
    fontSize: 48,
    fontWeight: 'bold',
    fontFamily: 'sans',
    textColor: '#ffffff',
    backgroundColor: '#000000',
    strobeMode: 'off',
    strobeSpeed: 200,
    strobeColor1: '#ff0000',
    strobeColor2: '#ffffff',
    backgroundMode: 'solid',
    splitColorLeft: '#000000',
    splitColorRight: '#ff0000',
    splitSwap: false,
    splitSwapSpeed: 500,
    blinkMode: 'off',
    separator: '   ✦   ',
    isSynced: false,
    syncStartTime: null,
    syncOffset: 0,
};

export const FONT_FAMILY_IDS = ['sans', 'mono', 'serif', 'impact'] as const;

export function parseConfig(raw: unknown): RunningTextConfig {
    if (!isRecord(raw)) return DEFAULT_CONFIG;
    const d = DEFAULT_CONFIG;
    return {
        text: readString(raw.text, d.text),
        textAlign: readOption(raw.textAlign, ['left', 'center', 'right'], d.textAlign),
        direction: readOption(raw.direction, ['left', 'right'], d.direction),
        speed: readNumber(raw.speed, d.speed, 0, 10),
        fontSize: readNumber(raw.fontSize, d.fontSize, 16, 200),
        fontWeight: readOption(raw.fontWeight, ['normal', 'bold'], d.fontWeight),
        fontFamily: readOption(raw.fontFamily, FONT_FAMILY_IDS, d.fontFamily),
        textColor: readColor(raw.textColor, d.textColor),
        backgroundColor: readColor(raw.backgroundColor, d.backgroundColor),
        strobeMode: readOption(raw.strobeMode, ['off', 'custom'], d.strobeMode),
        strobeSpeed: readNumber(raw.strobeSpeed, d.strobeSpeed, STROBE_INTERVAL.min, STROBE_INTERVAL.max),
        strobeColor1: readColor(raw.strobeColor1, d.strobeColor1),
        strobeColor2: readColor(raw.strobeColor2, d.strobeColor2),
        backgroundMode: readOption(raw.backgroundMode, ['solid', 'split'], d.backgroundMode),
        splitColorLeft: readColor(raw.splitColorLeft, d.splitColorLeft),
        splitColorRight: readColor(raw.splitColorRight, d.splitColorRight),
        splitSwap: readBoolean(raw.splitSwap, d.splitSwap),
        splitSwapSpeed: readNumber(raw.splitSwapSpeed, d.splitSwapSpeed, SWAP_INTERVAL.min, SWAP_INTERVAL.max),
        blinkMode: readOption(raw.blinkMode, ['off', 'slow', 'medium', 'fast'], d.blinkMode),
        separator: readString(raw.separator, d.separator),
        isSynced: readBoolean(raw.isSynced, d.isSynced),
        syncStartTime:
            typeof raw.syncStartTime === 'number' && Number.isFinite(raw.syncStartTime) ? raw.syncStartTime : null,
        syncOffset: readNumber(raw.syncOffset, d.syncOffset, 0, 10_000),
    };
}

export function configFromQuery(params: URLSearchParams): RunningTextConfig {
    const raw: Record<string, unknown> = {};
    for (const [key, fallback] of Object.entries(DEFAULT_CONFIG)) {
        const value = params.get(key);
        if (value === null) continue;
        if (typeof fallback === 'string') raw[key] = value;
        else if (typeof fallback === 'boolean') raw[key] = value === 'true';
        else raw[key] = Number(value);
    }
    return parseConfig(raw);
}

export function configToQuery(config: RunningTextConfig): string {
    const params = new URLSearchParams();
    Object.entries(config).forEach(([key, value]) => {
        // A start time only means something to other devices while sync is on.
        if (value === null || (key === 'syncStartTime' && !config.isSynced)) return;
        params.set(key, String(value));
    });
    return params.toString();
}
