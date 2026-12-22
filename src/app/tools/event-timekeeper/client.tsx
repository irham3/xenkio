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
        <div className="space-y-10">
            <div>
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
                {state.isRunning && (
                    <button type="button" onClick={toggleFocusMode} className="link-action">
                        Presenter focus mode
                    </button>
                )}
            </div>

            <section>
                <div className="flex flex-wrap items-center justify-between gap-x-6">
                    <h2 className="text-xl font-semibold text-ink">Running order</h2>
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
                <p className="mt-3 text-gray-600">
                    Double-click a session to edit it. Keys: Space pause, N next, P previous, F focus
                </p>
            </section>

            <TimekeeperSettings
                config={config}
                onChange={updateConfig}
                totalDuration={totalDurationMinutes}
                estimatedEnd={estimatedEndTime}
            />
        </div>
    );
}
