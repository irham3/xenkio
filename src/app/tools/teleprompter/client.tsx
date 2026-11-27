'use client';

import { useCallback } from 'react';
import { useTeleprompter } from '@/features/teleprompter/hooks/use-teleprompter';
import { TeleprompterSetup } from '@/features/teleprompter/components/teleprompter-setup';
import { TeleprompterDisplay } from '@/features/teleprompter/components/teleprompter-display';
import { ReadingDisplay } from '@/features/teleprompter/components/reading-display';
import { FONT_SIZE, SCROLL_SPEED } from '@/features/teleprompter/lib/storage';

const clamp = (value: number, { min, max }: { min: number; max: number }) => Math.min(max, Math.max(min, value));

export default function TeleprompterClient() {
    const {
        config,
        mode,
        state,
        scrollRef,
        updateConfig,
        startTeleprompter,
        startReading,
        backToSetup,
        togglePlay,
        pause,
        resetScroll,
        goNext,
        goPrev,
    } = useTeleprompter();

    const handleFontSizeChange = useCallback(
        (delta: number) => {
            updateConfig({ fontSize: clamp(config.fontSize + delta, FONT_SIZE) });
        },
        [config.fontSize, updateConfig],
    );

    const handleSpeedChange = useCallback(
        (delta: number) => {
            updateConfig({ scrollSpeed: clamp(config.scrollSpeed + delta, SCROLL_SPEED) });
        },
        [config.scrollSpeed, updateConfig],
    );

    if (mode === 'teleprompter') {
        return (
            <TeleprompterDisplay
                config={config}
                state={state}
                scrollRef={scrollRef}
                onTogglePlay={togglePlay}
                onReset={resetScroll}
                onBack={backToSetup}
                onUserScroll={pause}
                onFontSizeChange={handleFontSizeChange}
                onSpeedChange={handleSpeedChange}
            />
        );
    }

    if (mode === 'reading') {
        return (
            <ReadingDisplay
                config={config}
                state={state}
                onNext={goNext}
                onPrev={goPrev}
                onBack={backToSetup}
                onFontSizeChange={handleFontSizeChange}
            />
        );
    }

    return (
        <div className="container mx-auto px-4 py-12 max-w-4xl">
            <div className="text-center mb-12">
                <h1 className="text-4xl md:text-5xl font-black text-gray-900 mb-4">Teleprompter</h1>
                <p className="text-gray-500 text-lg max-w-xl mx-auto">
                    Read scripts with ease — auto-scroll teleprompter mode or reading mode with
                    next/prev navigation.
                </p>
            </div>
            <TeleprompterSetup
                config={config}
                updateConfig={updateConfig}
                onStartTeleprompter={startTeleprompter}
                onStartReading={startReading}
            />
        </div>
    );
}
