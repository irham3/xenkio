'use client';

import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { toast } from 'sonner';
import { Switch } from '@/components/ui/switch';
import { Choices } from '@/components/tools/spread';
import { CommitNumberInput } from '@/features/timer/components/commit-number-input';
import { formatClock, secondsLeft } from '@/features/timer/lib/countdown';
import { useShortcuts } from '@/features/timer/lib/shortcuts';
import { useDocumentTitle } from '@/features/timer/lib/use-document-title';
import { usePomodoro } from '../hooks/use-pomodoro';
import { MAX_LONG_BREAK_EVERY, MAX_MINUTES, MODES, TIMER_MODES } from '../constants';
import { requestNotificationPermission } from '../lib/notify';
import { Dial } from './dial';

const DURATION_FIELDS = [
    { key: 'pomodoro', label: 'Focus' },
    { key: 'shortBreak', label: 'Short' },
    { key: 'longBreak', label: 'Long' },
] as const;

export function PomodoroTimer() {
    const {
        mode,
        status,
        timeLeftMs,
        isActive,
        progress,
        completed,
        settings,
        switchMode,
        toggleTimer,
        resetTimer,
        resetCount,
        updateSettings,
    } = usePomodoro();

    const clock = formatClock(secondsLeft(timeLeftMs));

    useDocumentTitle(status === 'idle' ? null : `${clock} - ${TIMER_MODES[mode].label}`);
    useShortcuts({ ' ': toggleTimer, r: resetTimer });

    const [showSettings, setShowSettings] = React.useState(false);

    const setNotifications = async (enabled: boolean) => {
        if (!enabled) {
            updateSettings({ notificationsEnabled: false });
            return;
        }
        const permission = await requestNotificationPermission();
        updateSettings({ notificationsEnabled: permission === 'granted' });
        if (permission === 'unsupported') {
            toast.error('This browser does not support notifications. The chime still plays.');
        } else if (permission !== 'granted') {
            toast.error('Notifications are blocked. Allow them in your browser settings.');
        }
    };

    return (
        <div className="space-y-6">
            <Choices
                legend="Session"
                name="pomodoro-mode"
                value={mode}
                options={MODES.map((value) => ({ value, label: TIMER_MODES[value].label }))}
                onChange={switchMode}
            />

            <div className="grid items-center gap-8 md:grid-cols-2">
                <Dial progress={progress} />

                <div>
                    <div
                        role="timer"
                        className={`font-semibold tracking-tight text-ink tabular-nums ${
                            clock.length > 5 ? 'text-7xl' : 'text-8xl min-[54rem]:text-9xl'
                        }`}
                    >
                        {clock}
                    </div>
                    <p className="text-lg font-medium text-ink">
                        {isActive
                            ? mode === 'pomodoro'
                                ? 'Focus'
                                : 'Break'
                            : status === 'paused'
                              ? 'Paused'
                              : 'Ready'}
                    </p>
                    <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2">
                        <button type="button" onClick={toggleTimer} className="btn-primary min-w-32">
                            {isActive ? 'Pause' : 'Start'}
                        </button>
                        <button type="button" onClick={resetTimer} className="btn-secondary">
                            Reset timer
                        </button>
                        <label className="flex min-h-11 cursor-pointer items-center gap-2 text-ink">
                            <input
                                type="checkbox"
                                checked={settings.soundEnabled}
                                onChange={() => updateSettings({ soundEnabled: !settings.soundEnabled })}
                                className="size-[1.125rem] accent-primary"
                            />
                            Alarm sound
                        </label>
                    </div>
                    <p className="mt-4 text-ink">
                        Focus sessions completed today: <strong className="tabular-nums">{completed}</strong>, long
                        break every {settings.longBreakEvery}
                    </p>
                    {completed > 0 && (
                        <>
                            <div aria-hidden="true" className="theme-fixed flex flex-wrap gap-1.5 py-1">
                                {Array.from({ length: Math.min(completed, 24) }, (_, i) => (
                                    <span
                                        key={i}
                                        className="size-5 rounded-full border-2 border-[#0a1a2a] bg-[#e8553e]"
                                    />
                                ))}
                            </div>
                            <button type="button" onClick={resetCount} className="link-action">
                                Reset count
                            </button>
                        </>
                    )}
                    <p className="hidden text-gray-600 md:block">Space: start or pause, R: reset</p>
                </div>
            </div>

            <div>
                <button
                    type="button"
                    className="link-action"
                    aria-expanded={showSettings}
                    onClick={() => setShowSettings(!showSettings)}
                >
                    {showSettings ? 'Hide settings' : 'Configure timer'}
                </button>

                <AnimatePresence>
                    {showSettings && (
                        <motion.div
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: 'auto', opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            className="overflow-hidden"
                        >
                            <div className="grid max-w-2xl gap-8 pt-4 sm:grid-cols-2">
                                <div>
                                    <div className="grid grid-cols-3 gap-4">
                                        {DURATION_FIELDS.map(({ key, label }) => (
                                            <div key={key}>
                                                <label htmlFor={`pomodoro-${key}`} className="font-medium text-ink">
                                                    {label}
                                                </label>
                                                <CommitNumberInput
                                                    id={`pomodoro-${key}`}
                                                    className="mt-1"
                                                    value={settings[key]}
                                                    min={1}
                                                    max={MAX_MINUTES}
                                                    onCommit={(value) => updateSettings({ [key]: value })}
                                                />
                                            </div>
                                        ))}
                                    </div>
                                    <p className="mt-2 text-gray-600">
                                        Minutes. A session in progress keeps its length
                                    </p>
                                    <label htmlFor="long-break-every" className="mt-4 block font-medium text-ink">
                                        Focus sessions per long break
                                    </label>
                                    <CommitNumberInput
                                        id="long-break-every"
                                        className="mt-1 w-24"
                                        value={settings.longBreakEvery}
                                        min={1}
                                        max={MAX_LONG_BREAK_EVERY}
                                        onCommit={(longBreakEvery) => updateSettings({ longBreakEvery })}
                                    />
                                </div>
                                <div className="space-y-2">
                                    {(
                                        [
                                            ['auto-breaks', 'Auto-start breaks', 'autoStartBreaks'],
                                            ['auto-pomodoros', 'Auto-start pomodoros', 'autoStartPomodoros'],
                                        ] as const
                                    ).map(([id, label, key]) => (
                                        <div key={id} className="flex min-h-11 items-center justify-between gap-4">
                                            <label htmlFor={id} className="text-ink">
                                                {label}
                                            </label>
                                            <Switch
                                                id={id}
                                                checked={settings[key]}
                                                onCheckedChange={(checked) => updateSettings({ [key]: checked })}
                                            />
                                        </div>
                                    ))}
                                    <div className="flex min-h-11 items-center justify-between gap-4">
                                        <label htmlFor="notifications" className="text-ink">
                                            Desktop notifications
                                        </label>
                                        <Switch
                                            id="notifications"
                                            checked={settings.notificationsEnabled}
                                            onCheckedChange={(c) => void setNotifications(c)}
                                        />
                                    </div>
                                </div>
                            </div>
                        </motion.div>
                    )}
                </AnimatePresence>
            </div>
        </div>
    );
}
