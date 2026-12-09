'use client';

import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Play, Pause, ArrowCounterClockwise, Sliders, SpeakerHigh, SpeakerSlash } from '@phosphor-icons/react/dist/ssr';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { CommitNumberInput } from '@/features/timer/components/commit-number-input';
import { formatClock, secondsLeft } from '@/features/timer/lib/countdown';
import { useShortcuts } from '@/features/timer/lib/shortcuts';
import { useDocumentTitle } from '@/features/timer/lib/use-document-title';
import { usePomodoro } from '../hooks/use-pomodoro';
import { MAX_LONG_BREAK_EVERY, MAX_MINUTES, MODES, TIMER_MODES } from '../constants';
import { requestNotificationPermission } from '../lib/notify';
import { cn } from '@/lib/utils';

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
        <div className="flex flex-col items-center justify-center w-full max-w-2xl mx-auto gap-8 md:gap-12">
            {/* Tabs */}
            <div className="flex w-full justify-center">
                <Tabs
                    value={mode}
                    onValueChange={(value) => {
                        const next = MODES.find((candidate) => candidate === value);
                        if (next) switchMode(next);
                    }}
                    className="flex w-full justify-center"
                >
                    <TabsList className="grid w-full max-w-sm grid-cols-3">
                        <TabsTrigger value="pomodoro" className="h-11 px-2">
                            Pomodoro
                        </TabsTrigger>
                        <TabsTrigger value="shortBreak" className="h-11 px-2">
                            Short break
                        </TabsTrigger>
                        <TabsTrigger value="longBreak" className="h-11 px-2">
                            Long break
                        </TabsTrigger>
                    </TabsList>
                </Tabs>
            </div>

            <div className="relative flex flex-col items-center">
                {/* Circular Timer */}
                <div className="relative w-64 h-64 md:w-80 md:h-80 flex items-center justify-center">
                    <svg className="w-full h-full transform -rotate-90" aria-hidden="true">
                        {/* Track */}
                        <circle
                            cx="50%"
                            cy="50%"
                            r="45%"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="8"
                            className="text-washi-deep"
                        />
                        {/* Indicator */}
                        <circle
                            cx="50%"
                            cy="50%"
                            r="45%"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="10"
                            strokeLinecap="round"
                            pathLength={100}
                            strokeDasharray={100}
                            strokeDashoffset={100 - progress}
                            className="text-brand motion-safe:transition-[stroke-dashoffset] motion-safe:duration-300 motion-safe:ease-linear"
                        />
                    </svg>

                    <div className="absolute inset-0 flex flex-col items-center justify-center">
                        <div
                            role="timer"
                            className={cn(
                                'font-sans font-semibold tracking-tight tabular-nums text-ink',
                                clock.length > 5 ? 'text-5xl md:text-6xl' : 'text-6xl md:text-7xl',
                            )}
                        >
                            {clock}
                        </div>
                        <p className={cn('mt-2 font-medium text-sm', isActive ? 'text-brand' : 'text-gray-500')}>
                            {isActive
                                ? mode === 'pomodoro'
                                    ? 'Focus'
                                    : 'Break'
                                : status === 'paused'
                                  ? 'Paused'
                                  : 'Ready'}
                        </p>
                    </div>
                </div>

                {/* Controls */}
                <div className="flex items-center gap-6 mt-8">
                    <Button
                        size="icon"
                        variant="ghost"
                        className="h-14 w-14 border border-gray-300 bg-surface text-gray-600 hover:bg-washi-deep hover:text-ink"
                        aria-label="Alarm sound"
                        aria-pressed={settings.soundEnabled}
                        onClick={() => updateSettings({ soundEnabled: !settings.soundEnabled })}
                    >
                        {settings.soundEnabled ? (
                            <SpeakerHigh weight="bold" className="h-6 w-6" />
                        ) : (
                            <SpeakerSlash weight="bold" className="h-6 w-6 text-gray-400" />
                        )}
                    </Button>

                    <Button
                        size="lg"
                        className="h-24 w-24 transition-transform active:scale-95"
                        onClick={toggleTimer}
                        aria-label={isActive ? 'Pause' : 'Start'}
                    >
                        {isActive ? (
                            <Pause className="h-10 w-10 fill-current" weight="bold" />
                        ) : (
                            <Play className="h-10 w-10 fill-current ml-1" weight="bold" />
                        )}
                    </Button>

                    <Button
                        size="icon"
                        variant="ghost"
                        className="h-14 w-14 border border-gray-300 bg-surface text-gray-600 hover:bg-washi-deep hover:text-ink"
                        onClick={resetTimer}
                        aria-label="Reset timer"
                    >
                        <ArrowCounterClockwise className="h-6 w-6" weight="bold" />
                    </Button>
                </div>
            </div>

            <div className="text-center text-sm text-gray-500">
                <p>
                    Focus sessions completed today:{' '}
                    <strong className="font-semibold text-ink tabular-nums">{completed}</strong>
                    {' · '}long break every {settings.longBreakEvery}
                </p>
                {completed > 0 && (
                    <button
                        type="button"
                        onClick={resetCount}
                        className="mt-1 min-h-11 text-xs text-gray-500 underline hover:text-ink"
                    >
                        Reset count
                    </button>
                )}
                <p className="hidden md:block mt-2 text-xs text-gray-400">Space: start or pause · R: reset</p>
            </div>

            {/* Settings */}
            <div className="w-full max-w-sm mx-auto">
                <Button
                    variant="ghost"
                    className="w-full flex items-center justify-center text-gray-500 hover:text-ink hover:bg-gray-50 rounded-xl"
                    onClick={() => setShowSettings(!showSettings)}
                >
                    <Sliders className="h-4 w-4 mr-2" weight="bold" />
                    <span>{showSettings ? 'Hide settings' : 'Configure timer'}</span>
                </Button>

                <AnimatePresence>
                    {showSettings && (
                        <motion.div
                            initial={{ height: 0, opacity: 0, marginTop: 0 }}
                            animate={{ height: 'auto', opacity: 1, marginTop: 24 }}
                            exit={{ height: 0, opacity: 0, marginTop: 0 }}
                            className="overflow-hidden"
                        >
                            <div className="space-y-6 border-t border-gray-200 pt-6">
                                <div className="grid grid-cols-3 gap-4">
                                    {DURATION_FIELDS.map(({ key, label }) => (
                                        <div key={key} className="space-y-2">
                                            <Label
                                                htmlFor={`pomodoro-${key}`}
                                                className="text-xs font-semibold text-gray-500 "
                                            >
                                                {label}
                                            </Label>
                                            <CommitNumberInput
                                                id={`pomodoro-${key}`}
                                                className="text-center font-medium"
                                                value={settings[key]}
                                                min={1}
                                                max={MAX_MINUTES}
                                                onCommit={(value) => updateSettings({ [key]: value })}
                                            />
                                        </div>
                                    ))}
                                </div>
                                <p className="text-xs text-gray-400">Minutes. A session in progress keeps its length</p>

                                <div className="space-y-3 pt-4 border-t border-gray-200">
                                    <div className="flex items-center justify-between gap-4">
                                        <Label htmlFor="long-break-every" className="text-sm font-medium text-gray-700">
                                            Focus sessions per long break
                                        </Label>
                                        <CommitNumberInput
                                            id="long-break-every"
                                            className="w-20 text-center font-medium"
                                            value={settings.longBreakEvery}
                                            min={1}
                                            max={MAX_LONG_BREAK_EVERY}
                                            onCommit={(longBreakEvery) => updateSettings({ longBreakEvery })}
                                        />
                                    </div>
                                    <div className="flex items-center justify-between">
                                        <Label htmlFor="auto-breaks" className="text-sm font-medium text-gray-700">
                                            Auto-start breaks
                                        </Label>
                                        <Switch
                                            id="auto-breaks"
                                            checked={settings.autoStartBreaks}
                                            onCheckedChange={(c) => updateSettings({ autoStartBreaks: c })}
                                        />
                                    </div>
                                    <div className="flex items-center justify-between">
                                        <Label htmlFor="auto-pomodoros" className="text-sm font-medium text-gray-700">
                                            Auto-start pomodoros
                                        </Label>
                                        <Switch
                                            id="auto-pomodoros"
                                            checked={settings.autoStartPomodoros}
                                            onCheckedChange={(c) => updateSettings({ autoStartPomodoros: c })}
                                        />
                                    </div>
                                    <div className="flex items-center justify-between">
                                        <Label htmlFor="notifications" className="text-sm font-medium text-gray-700">
                                            Desktop notifications
                                        </Label>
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
