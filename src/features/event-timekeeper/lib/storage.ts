import { isRecord, readBoolean, readNumber, readOption, readString } from '@/features/timer/lib/parse';
import { createStoredValue } from '@/features/timer/lib/stored-value';
import { DEFAULT_CONFIG, DEFAULT_DATA, IDLE_SESSION, MAX_DURATION_MINUTES } from '../constants';
import type { EventItem, RunSession, TimekeeperConfig, TimekeeperData } from '../types';

function parseItems(raw: unknown): EventItem[] {
    if (!Array.isArray(raw)) return DEFAULT_DATA.items;
    const seen = new Set<string>();
    return raw.filter(isRecord).map((item) => {
        let id = readString(item.id, '');
        if (!id || seen.has(id)) id = crypto.randomUUID();
        seen.add(id);
        return {
            id,
            title: readString(item.title, 'Session'),
            presenter: readString(item.presenter, '-'),
            durationMinutes: Math.round(readNumber(item.durationMinutes, 15, 1, MAX_DURATION_MINUTES)),
            notes: readString(item.notes, ''),
        };
    });
}

function parseConfig(raw: unknown): TimekeeperConfig {
    if (!isRecord(raw)) return DEFAULT_CONFIG;
    return {
        eventStartTime: readString(raw.eventStartTime, DEFAULT_CONFIG.eventStartTime),
        autoAdvance: readBoolean(raw.autoAdvance, DEFAULT_CONFIG.autoAdvance),
        soundEnabled: readBoolean(raw.soundEnabled, DEFAULT_CONFIG.soundEnabled),
        warningThresholdMinutes: readNumber(raw.warningThresholdMinutes, DEFAULT_CONFIG.warningThresholdMinutes, 1, 30),
        criticalThresholdMinutes: readNumber(
            raw.criticalThresholdMinutes,
            DEFAULT_CONFIG.criticalThresholdMinutes,
            1,
            10,
        ),
    };
}

function parseDurations(raw: unknown): Record<string, number> {
    if (!isRecord(raw)) return {};
    return Object.fromEntries(
        Object.entries(raw).map(([id, value]) => [id, readNumber(value, 0, 0, Number.MAX_SAFE_INTEGER)]),
    );
}

function parseSession(raw: unknown, items: EventItem[]): RunSession {
    if (!isRecord(raw)) return IDLE_SESSION;
    const status = readOption(raw.status, ['idle', 'running', 'paused', 'finished'], 'idle');
    const activeId = items.find((item) => item.id === raw.activeId)?.id ?? null;
    const segmentStartedAt = typeof raw.segmentStartedAt === 'number' ? raw.segmentStartedAt : null;
    const pausedAt = typeof raw.pausedAt === 'number' ? raw.pausedAt : null;
    const isBroken =
        status === 'idle' ||
        (status !== 'finished' && activeId === null) ||
        (status === 'running' && segmentStartedAt === null);
    if (isBroken) return IDLE_SESSION;
    return {
        status,
        activeId,
        segmentStartedAt,
        pausedAt,
        elapsedMs: parseDurations(raw.elapsedMs),
        pausedMs: parseDurations(raw.pausedMs),
    };
}

/** A run saved by the earlier counter-based version comes back paused where it was. */
function parseLegacySession(raw: Record<string, unknown>, items: EventItem[]): RunSession {
    const active = typeof raw.activeIndex === 'number' ? items[raw.activeIndex] : undefined;
    if (!active || raw.isRunning !== true) return IDLE_SESSION;
    const seconds = parseDurations(raw.elapsedSecondsMap);
    return {
        ...IDLE_SESSION,
        status: 'paused',
        activeId: active.id,
        elapsedMs: Object.fromEntries(Object.entries(seconds).map(([id, value]) => [id, value * 1000])),
    };
}

function parseData(raw: unknown): TimekeeperData {
    if (!isRecord(raw)) return DEFAULT_DATA;
    const items = parseItems(raw.items);
    return {
        items,
        config: parseConfig(raw.config),
        session: raw.session ? parseSession(raw.session, items) : parseLegacySession(raw, items),
        isFocusMode: readBoolean(raw.isFocusMode, false),
    };
}

export const timekeeperStore = createStoredValue('xenkio-event-timekeeper-v1', DEFAULT_DATA, parseData);
