'use client';

import {
    useEventTimekeeper,
    ActiveDisplay,
    EventList,
    ImportExport,
    FocusMode,
    TimekeeperSettings,
} from '@/features/event-timekeeper';
import { useShortcuts } from '@/features/timer/lib/shortcuts';
import { ArrowsOut, CalendarBlank } from '@phosphor-icons/react/dist/ssr';

export function EventTimekeeperClient() {
    const {
        state,
        config,
        items,
        activeEvent,
        nextEvent,
        remainingSeconds,
        totalDurationMinutes,
        estimatedEndTime,
        startSchedule,
        pause,
        resume,
        stop,
        advanceNext,
        goToPrevious,
        jumpTo,
        addEvent,
        removeEvent,
        updateEvent,
        reorderEvents,
        adjustDuration,
        importEvents,
        updateConfig,
        toggleFocusMode,
    } = useEventTimekeeper();

    useShortcuts({
        ' ': () => {
            if (!state.isRunning) return;
            if (state.isPaused) resume();
            else pause();
        },
        n: advanceNext,
        p: goToPrevious,
        f: () => {
            if (state.isRunning || state.isFocusMode) toggleFocusMode();
        },
        escape: () => {
            if (state.isFocusMode) toggleFocusMode();
        },
    });

    // Focus Mode Overlay
    if (state.isFocusMode) {
        return (
            <FocusMode
                activeEvent={activeEvent}
                nextEvent={nextEvent}
                remainingSeconds={remainingSeconds}
                isPaused={state.isPaused}
                isFinished={state.isFinished}
                warningThreshold={config.warningThresholdMinutes}
                criticalThreshold={config.criticalThresholdMinutes}
                onToggleFocus={toggleFocusMode}
                onPause={pause}
                onResume={resume}
                onNext={advanceNext}
            />
        );
    }

    return (
        <div className="space-y-6">
            {/* Active Display */}
            <ActiveDisplay
                activeEvent={activeEvent}
                nextEvent={nextEvent}
                remainingSeconds={remainingSeconds}
                isRunning={state.isRunning}
                isPaused={state.isPaused}
                isFinished={state.isFinished}
                warningThreshold={config.warningThresholdMinutes}
                criticalThreshold={config.criticalThresholdMinutes}
                onStart={startSchedule}
                onPause={pause}
                onResume={resume}
                onStop={stop}
                onNext={advanceNext}
                onPrevious={goToPrevious}
            />

            {/* Focus Mode Button */}
            {state.isRunning && (
                <div className="flex justify-center">
                    <button
                        onClick={toggleFocusMode}
                        className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-gray-600 border border-gray-200 rounded-lg hover:text-primary-600 hover:border-primary-300 transition-colors bg-surface"
                    >
                        <ArrowsOut className="w-4 h-4" weight="duotone" />
                        Presenter focus mode
                    </button>
                </div>
            )}

            {/* Two Column Layout */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                {/* Schedule */}
                <div className="lg:col-span-8">
                    <div className="panel p-5">
                        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                            <h2 className="text-base font-semibold text-ink flex items-center gap-2">
                                <CalendarBlank className="w-4 h-4 text-primary-700" weight="duotone" />
                                Schedule
                            </h2>
                            <ImportExport items={items} onImport={importEvents} />
                        </div>

                        <EventList
                            schedule={state.events}
                            items={items}
                            activeIndex={state.activeIndex}
                            isRunning={state.isRunning}
                            onReorder={reorderEvents}
                            onAddEvent={addEvent}
                            onRemoveEvent={removeEvent}
                            onUpdateEvent={updateEvent}
                            onAdjustDuration={adjustDuration}
                            onJumpTo={jumpTo}
                        />
                    </div>
                </div>

                {/* Settings */}
                <div className="lg:col-span-4">
                    <div className="panel p-5">
                        <TimekeeperSettings
                            config={config}
                            onChange={updateConfig}
                            totalDuration={totalDurationMinutes}
                            estimatedEnd={estimatedEndTime}
                        />
                    </div>

                    <div className="mt-4 space-y-1 px-1 text-xs text-gray-600">
                        <p>Double-click a session to edit it</p>
                        <p>Keys: Space pause, N next, P previous, F focus</p>
                    </div>
                </div>
            </div>
        </div>
    );
}
