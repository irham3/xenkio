'use client';

import { PomodoroTimer } from '@/features/pomodoro-timer/components/pomodoro-timer';

export function PomodoroClient() {
    return (
        <div className="mx-auto w-full max-w-3xl px-4 py-8 sm:px-8">
            <div className="panel px-4 py-8 sm:p-10">
                <PomodoroTimer />
            </div>
        </div>
    );
}
