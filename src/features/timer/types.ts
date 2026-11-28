export type TimerMode = 'countdown' | 'deadline';

export interface TimerConfig {
    mode: TimerMode;
    duration: number; // seconds, countdown mode
    deadline: string; // local `YYYY-MM-DDTHH:mm`, deadline mode
    label: string;
    soundEnabled: boolean;
}

export type TimerStatus = 'idle' | 'running' | 'paused' | 'done';

export interface TimerSession {
    status: TimerStatus;
    endAt: number | null; // epoch ms while running
    remainingMs: number; // frozen value while paused or done
    totalMs: number;
}

export interface TimerData {
    config: TimerConfig;
    session: TimerSession;
}
