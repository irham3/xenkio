export type EventStatus = 'upcoming' | 'ongoing' | 'completed';

export interface EventItem {
    id: string;
    title: string;
    presenter: string;
    durationMinutes: number;
    notes: string;
}

export interface ScheduleEvent extends EventItem {
    startTime: string;        // HH:mm — planned
    endTime: string;          // HH:mm — planned
    actualStartTime: string;  // HH:mm — adjusted for delays
    actualEndTime: string;    // HH:mm — adjusted for delays
    status: EventStatus;
    elapsedSeconds: number;
    delayMinutes: number;     // cumulative delay from original schedule (positive = late)
}

export interface TimekeeperConfig {
    eventStartTime: string; // HH:mm — the time the first event starts
    autoAdvance: boolean;
    soundEnabled: boolean;
    warningThresholdMinutes: number;
    criticalThresholdMinutes: number;
}

export type RunStatus = 'idle' | 'running' | 'paused' | 'finished';

/** Run progress, stored as timestamps so it stays correct in hidden tabs and across reloads. */
export interface RunSession {
    status: RunStatus;
    activeId: string | null;
    segmentStartedAt: number | null; // epoch ms, while running
    pausedAt: number | null; // epoch ms, while paused
    elapsedMs: Record<string, number>; // talk time per session, excluding the open segment
    pausedMs: Record<string, number>; // pause time per session; it delays the schedule
}

export interface TimekeeperData {
    items: EventItem[];
    config: TimekeeperConfig;
    session: RunSession;
    isFocusMode: boolean;
}
