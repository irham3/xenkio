'use client';

import { useRunningText } from '@/features/running-text/hooks/use-running-text';
import { RunningTextDisplay } from '@/features/running-text/components/running-text-display';
import { RunningTextControls } from '@/features/running-text/components/running-text-controls';

export default function RunningTextClient() {
    const { config, playback, updateConfig, resetConfig, getShareUrl } = useRunningText();

    return (
        <div className="space-y-6">
            {/* The sign stays in view while the controls under it are changed. */}
            <div className="-m-4 mb-0 sm:-m-7 sm:mb-0">
                <div className="theme-fixed overflow-hidden bg-ink">
                    <RunningTextDisplay config={config} playback={playback} />
                </div>
            </div>
            <p className="text-gray-600">Space pauses, F toggles fullscreen, Esc exits</p>
            <RunningTextControls
                config={config}
                updateConfig={updateConfig}
                onReset={resetConfig}
                getShareUrl={getShareUrl}
            />
        </div>
    );
}
