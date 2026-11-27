'use client';

import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Play, Pause, ArrowCounterClockwise, Sliders, SpeakerHigh, SpeakerSlash } from '@phosphor-icons/react/dist/ssr';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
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

    // Dynamic color maps based on global theme
    const modeColors = {
        pomodoro: {
            text: 'text-primary-600',
            ring: 'text-primary-500',
            bg: 'bg-primary-50',
            button: 'bg-primary-600 hover:bg-primary-700 ring-primary-100',
            shadow: 'shadow-primary-lg'
        },
        shortBreak: {
            text: 'text-success-600',
            ring: 'text-success-500',
            bg: 'bg-success-50',
            button: 'bg-success-600 hover:bg-success-700 ring-success-100',
            shadow: 'shadow-xl'
        },
        longBreak: {
            text: 'text-accent-600',
            ring: 'text-accent-500',
            bg: 'bg-accent-50',
            button: 'bg-accent-600 hover:bg-accent-700 ring-accent-100',
            shadow: 'shadow-xl'
        }
    };

    const currentTheme = modeColors[mode];

    return (
        <div className="flex flex-col items-center justify-center w-full max-w-2xl mx-auto gap-8 md:gap-12">
            {/* Tabs */}
            <div className="w-full bg-gray-100/80 backdrop-blur-sm p-1.5 rounded-2xl ring-1 ring-gray-200/50 shadow-inner max-w-sm mx-auto">
                <Tabs
                    value={mode}
                    onValueChange={(value) => {
                        const next = MODES.find((candidate) => candidate === value);
                        if (next) switchMode(next);
                    }}
                    className="w-full"
                >
                    <TabsList className="w-full grid grid-cols-3 bg-transparent gap-1 p-0 h-auto">
                        <TabsTrigger
                            value="pomodoro"
                            className="py-2.5 rounded-xl data-[state=active]:bg-white data-[state=active]:text-primary-600 data-[state=active]:shadow-sm font-medium transition-all duration-300"
                        >
                            Pomodoro
                        </TabsTrigger>
                        <TabsTrigger
                            value="shortBreak"
                            className="py-2.5 rounded-xl data-[state=active]:bg-white data-[state=active]:text-success-600 data-[state=active]:shadow-sm font-medium transition-all duration-300"
                        >
                            Short Break
                        </TabsTrigger>
                        <TabsTrigger
                            value="longBreak"
                            className="py-2.5 rounded-xl data-[state=active]:bg-white data-[state=active]:text-accent-600 data-[state=active]:shadow-sm font-medium transition-all duration-300"
                        >
                            Long Break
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
                            className="text-gray-100/50"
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
                            className={cn(
                                "drop-shadow-md motion-safe:transition-all motion-safe:duration-300 motion-safe:ease-linear",
                                currentTheme.ring
                            )}
                        />
                    </svg>

                    <div className="absolute inset-0 flex flex-col items-center justify-center">
                        <div
                            role="timer"
                            className={cn(
                                "font-sans font-bold tracking-tight tabular-nums text-gray-900",
                                clock.length > 5 ? "text-5xl md:text-6xl" : "text-6xl md:text-7xl"
                            )}
                        >
                            {clock}
                        </div>
                        <p className={cn("mt-2 font-medium uppercase tracking-[0.2em] text-sm", isActive ? currentTheme.text : 'text-gray-400')}>
                            {isActive ? (mode === 'pomodoro' ? 'Focus' : 'Break') : status === 'paused' ? 'Paused' : 'Ready'}
                        </p>
                    </div>
                </div>

                {/* Controls */}
                <div className="flex items-center gap-6 mt-8">
                    <Button
                        size="icon"
                        variant="ghost"
                        className="h-14 w-14 rounded-2xl bg-gray-50 text-gray-500 hover:text-primary-600 hover:bg-white border border-gray-200 shadow-sm transition-all"
                        aria-label="Alarm sound"
                        aria-pressed={settings.soundEnabled}
                        onClick={() => updateSettings({ soundEnabled: !settings.soundEnabled })}
                    >
                        {settings.soundEnabled ? <SpeakerHigh className="h-6 w-6" /> : <SpeakerSlash className="h-6 w-6 text-gray-400" />}
                    </Button>

                    <Button
                        size="lg"
                        className={cn(
                            "h-24 w-24 rounded-3xl text-white transition-all transform hover:scale-105 active:scale-95 flex items-center justify-center ring-4 ring-offset-2 ring-offset-white ring-transparent",
                            currentTheme.button,
                            currentTheme.shadow
                        )}
                        onClick={toggleTimer}
                        aria-label={isActive ? 'Pause' : 'Start'}
                    >
                        {isActive ? <Pause className="h-10 w-10 fill-current"  weight="duotone"/> : <Play className="h-10 w-10 fill-current ml-1"  weight="duotone"/>}
                    </Button>

                    <Button
                        size="icon"
                        variant="ghost"
                        className="h-14 w-14 rounded-2xl bg-gray-50 text-gray-500 hover:text-primary-600 hover:bg-white border border-gray-200 shadow-sm transition-all"
                        onClick={resetTimer}
                        aria-label="Reset timer"
                    >
                        <ArrowCounterClockwise className="h-6 w-6"  weight="duotone"/>
                    </Button>
                </div>
            </div>

            <div className="text-center text-sm text-gray-500">
                <p>
                    Focus sessions completed today: <strong className="text-gray-900 tabular-nums">{completed}</strong>
                    {' · '}long break every {settings.longBreakEvery}
                </p>
                {completed > 0 && (
                    <button type="button" onClick={resetCount} className="mt-1 text-xs text-gray-400 underline hover:text-gray-700">
                        Reset count
                    </button>
                )}
                <p className="hidden md:block mt-2 text-xs text-gray-400">Space: start or pause · R: reset</p>
            </div>

            {/* Settings */}
            <div className="w-full max-w-sm mx-auto">
                <Button
                    variant="ghost"
                    className="w-full flex items-center justify-center text-gray-500 hover:text-gray-900 hover:bg-gray-50 rounded-xl"
                    onClick={() => setShowSettings(!showSettings)}
                >
                    <Sliders className="h-4 w-4 mr-2"  weight="duotone"/>
                    <span>{showSettings ? 'Hide Settings' : 'Configure Timer'}</span>
                </Button>

                <AnimatePresence>
                    {showSettings && (
                        <motion.div
                            initial={{ height: 0, opacity: 0, marginTop: 0 }}
                            animate={{ height: 'auto', opacity: 1, marginTop: 24 }}
                            exit={{ height: 0, opacity: 0, marginTop: 0 }}
                            className="overflow-hidden"
                        >
                            <Card className="p-6 space-y-6 shadow-medium bg-gray-50/50 border-gray-200 rounded-2xl">
                                <div className="grid grid-cols-3 gap-4">
                                    {DURATION_FIELDS.map(({ key, label }) => (
                                        <div key={key} className="space-y-2">
                                            <Label htmlFor={`pomodoro-${key}`} className="text-xs font-semibold text-gray-500 uppercase tracking-wider">{label}</Label>
                                            <CommitNumberInput
                                                id={`pomodoro-${key}`}
                                                className="bg-white border-gray-200 text-center font-medium shadow-sm"
                                                value={settings[key]}
                                                min={1}
                                                max={MAX_MINUTES}
                                                onCommit={(value) => updateSettings({ [key]: value })}
                                            />
                                        </div>
                                    ))}
                                </div>
                                <p className="text-xs text-gray-400">
                                    Minutes. A change applies to the next session if one is in progress.
                                </p>

                                <div className="space-y-3 pt-4 border-t border-gray-200">
                                    <div className="flex items-center justify-between gap-4">
                                        <Label htmlFor="long-break-every" className="text-sm font-medium text-gray-700">Focus sessions per long break</Label>
                                        <CommitNumberInput
                                            id="long-break-every"
                                            className="w-20 bg-white border-gray-200 text-center font-medium shadow-sm"
                                            value={settings.longBreakEvery}
                                            min={1}
                                            max={MAX_LONG_BREAK_EVERY}
                                            onCommit={(longBreakEvery) => updateSettings({ longBreakEvery })}
                                        />
                                    </div>
                                    <div className="flex items-center justify-between">
                                        <Label htmlFor="auto-breaks" className="text-sm font-medium text-gray-700">Auto-start Breaks</Label>
                                        <Switch
                                            id="auto-breaks"
                                            checked={settings.autoStartBreaks}
                                            onCheckedChange={(c) => updateSettings({ autoStartBreaks: c })}
                                        />
                                    </div>
                                    <div className="flex items-center justify-between">
                                        <Label htmlFor="auto-pomodoros" className="text-sm font-medium text-gray-700">Auto-start Pomodoros</Label>
                                        <Switch
                                            id="auto-pomodoros"
                                            checked={settings.autoStartPomodoros}
                                            onCheckedChange={(c) => updateSettings({ autoStartPomodoros: c })}
                                        />
                                    </div>
                                    <div className="flex items-center justify-between">
                                        <Label htmlFor="notifications" className="text-sm font-medium text-gray-700">Desktop notifications</Label>
                                        <Switch
                                            id="notifications"
                                            checked={settings.notificationsEnabled}
                                            onCheckedChange={(c) => void setNotifications(c)}
                                        />
                                    </div>
                                </div>
                            </Card>
                        </motion.div>
                    )}
                </AnimatePresence>
            </div>
        </div>
    );
}
