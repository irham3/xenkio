'use client';

import { TimekeeperConfig } from '../types';
import { Gear } from '@phosphor-icons/react/dist/ssr';
import { CommitNumberInput } from '@/features/timer/components/commit-number-input';

interface TimekeeperSettingsProps {
    config: TimekeeperConfig;
    onChange: (config: Partial<TimekeeperConfig>) => void;
    totalDuration: number;
    estimatedEnd: string;
}

export function TimekeeperSettings({ config, onChange, totalDuration, estimatedEnd }: TimekeeperSettingsProps) {
    const totalH = Math.floor(totalDuration / 60);
    const totalM = totalDuration % 60;

    return (
        <div className="space-y-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-gray-700">
                <Gear className="w-4 h-4" weight="duotone" />
                Settings
            </div>

            {/* Start Time */}
            <div className="space-y-1.5">
                <label htmlFor="event-start" className="text-xs font-medium text-gray-600">
                    Event start time
                </label>
                <input
                    id="event-start"
                    type="time"
                    value={config.eventStartTime}
                    onChange={(e) => onChange({ eventStartTime: e.target.value })}
                    className="field w-full px-3 text-sm font-mono"
                />
            </div>

            {/* Summary */}
            <div className="flex gap-4 text-xs text-gray-600">
                <span>
                    Total:{' '}
                    <strong className="text-gray-700">
                        {totalH}h {totalM}m
                    </strong>
                </span>
                <span>
                    Est. end: <strong className="text-gray-700">{estimatedEnd}</strong>
                </span>
            </div>

            {/* Auto Advance */}
            <label className="flex items-center gap-3 cursor-pointer">
                <input
                    type="checkbox"
                    checked={config.autoAdvance}
                    onChange={(e) => onChange({ autoAdvance: e.target.checked })}
                    className="w-4 h-4 rounded border-gray-300 text-primary-600 focus:ring-primary-500"
                />
                <span className="text-sm text-gray-600">Auto-advance to next session</span>
            </label>

            <label className="flex items-center gap-3 cursor-pointer">
                <input
                    type="checkbox"
                    checked={config.soundEnabled}
                    onChange={(e) => onChange({ soundEnabled: e.target.checked })}
                    className="w-4 h-4 rounded border-gray-300 text-primary-600 focus:ring-primary-500"
                />
                <span className="text-sm text-gray-600">Chime when a session runs out of time</span>
            </label>

            {/* Warning Thresholds */}
            <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                    <label htmlFor="warning-minutes" className="text-xs font-medium text-amber-600">
                        Warning (min)
                    </label>
                    <CommitNumberInput
                        id="warning-minutes"
                        min={1}
                        max={30}
                        value={config.warningThresholdMinutes}
                        onCommit={(warningThresholdMinutes) => onChange({ warningThresholdMinutes })}
                        className="bg-gray-50 border-gray-200 text-center focus-visible:ring-amber-500"
                    />
                </div>
                <div className="space-y-1">
                    <label htmlFor="critical-minutes" className="text-xs font-medium text-error-600">
                        Critical (min)
                    </label>
                    <CommitNumberInput
                        id="critical-minutes"
                        min={1}
                        max={10}
                        value={config.criticalThresholdMinutes}
                        onCommit={(criticalThresholdMinutes) => onChange({ criticalThresholdMinutes })}
                        className="bg-gray-50 border-gray-200 text-center focus-visible:ring-error-500"
                    />
                </div>
            </div>
        </div>
    );
}
