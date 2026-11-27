import type { EventItem, RunSession, TimekeeperConfig, TimekeeperData } from './types';

export const DEFAULT_CONFIG: TimekeeperConfig = {
    eventStartTime: '08:00',
    autoAdvance: false,
    soundEnabled: false,
    warningThresholdMinutes: 5,
    criticalThresholdMinutes: 1,
};

export const MAX_DURATION_MINUTES = 1440;

export const SAMPLE_EVENTS: EventItem[] = [
    { id: '1', title: 'Pembukaan & Sambutan', presenter: 'MC', durationMinutes: 10, notes: '' },
    { id: '2', title: 'Keynote: Inovasi Teknologi', presenter: 'Dr. Ahmad', durationMinutes: 45, notes: '' },
    { id: '3', title: 'Coffee Break', presenter: '-', durationMinutes: 15, notes: '' },
    { id: '4', title: 'Panel Diskusi', presenter: 'Tim Panel', durationMinutes: 60, notes: '' },
    { id: '5', title: 'Penutupan', presenter: 'MC', durationMinutes: 10, notes: '' },
];

export const IDLE_SESSION: RunSession = {
    status: 'idle',
    activeId: null,
    segmentStartedAt: null,
    pausedAt: null,
    elapsedMs: {},
    pausedMs: {},
};

export const DEFAULT_DATA: TimekeeperData = {
    items: SAMPLE_EVENTS,
    config: DEFAULT_CONFIG,
    session: IDLE_SESSION,
    isFocusMode: false,
};
