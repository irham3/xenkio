'use client';

import { useRunningText } from '@/features/running-text/hooks/use-running-text';
import { RunningTextDisplay } from '@/features/running-text/components/running-text-display';
import { RunningTextControls } from '@/features/running-text/components/running-text-controls';

export default function RunningTextClient() {
    const { config, playback, updateConfig, resetConfig, getShareUrl } = useRunningText();

    return (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Preview + Display */}
            <div className="min-w-0 space-y-3 lg:col-span-2 lg:sticky lg:top-24 lg:self-start">
                <div className="overflow-hidden rounded-[1.25rem] bg-ink">
                    <RunningTextDisplay config={config} playback={playback} />
                </div>
                <p className="text-sm text-gray-600 text-center">
                    Use the buttons in the top-right corner to pause or go fullscreen (keys: Space and F).
                    Press{' '}
                    <kbd className="px-1 py-0.5 bg-gray-100 rounded text-gray-600 border border-gray-200">
                        Esc
                    </kbd>{' '}
                    to exit fullscreen.
                </p>
            </div>

            {/* Controls */}
            <div className="panel p-5 sm:p-6 h-fit">
                <h2 className="text-lg font-semibold text-ink mb-5">Customize</h2>
                <RunningTextControls
                    config={config}
                    updateConfig={updateConfig}
                    onReset={resetConfig}
                    getShareUrl={getShareUrl}
                />
            </div>
        </div>
    );
}
