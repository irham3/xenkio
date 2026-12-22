'use client';

import { TimekeeperConfig } from '../types';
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

    const check = 'size-[1.125rem] accent-primary';

    return (
        <section className="space-y-3">
            <h2 className="text-xl font-semibold text-ink">Settings</h2>
            <p className="text-ink">
                Total{' '}
                <strong>
                    {totalH}h {totalM}m
                </strong>
                , estimated end <strong>{estimatedEnd}</strong>
            </p>
            <div className="flex flex-wrap items-end gap-x-6 gap-y-3">
                <label className="block">
                    <span className="block font-medium text-ink">Event start time</span>
                    <input
                        type="time"
                        value={config.eventStartTime}
                        onChange={(e) => onChange({ eventStartTime: e.target.value })}
                        className="field mt-1 w-40 font-mono"
                    />
                </label>
                <div>
                    <label htmlFor="warning-minutes" className="block font-medium text-ink">
                        Warning (min)
                    </label>
                    <CommitNumberInput
                        id="warning-minutes"
                        min={1}
                        max={30}
                        value={config.warningThresholdMinutes}
                        onCommit={(warningThresholdMinutes) => onChange({ warningThresholdMinutes })}
                        className="mt-1 w-28"
                    />
                </div>
                <div>
                    <label htmlFor="critical-minutes" className="block font-medium text-ink">
                        Critical (min)
                    </label>
                    <CommitNumberInput
                        id="critical-minutes"
                        min={1}
                        max={10}
                        value={config.criticalThresholdMinutes}
                        onCommit={(criticalThresholdMinutes) => onChange({ criticalThresholdMinutes })}
                        className="mt-1 w-28"
                    />
                </div>
            </div>
            <div>
                <label className="flex min-h-11 cursor-pointer items-center gap-2 text-ink">
                    <input
                        type="checkbox"
                        checked={config.autoAdvance}
                        onChange={(e) => onChange({ autoAdvance: e.target.checked })}
                        className={check}
                    />
                    Auto-advance to next session
                </label>
                <label className="flex min-h-11 cursor-pointer items-center gap-2 text-ink">
                    <input
                        type="checkbox"
                        checked={config.soundEnabled}
                        onChange={(e) => onChange({ soundEnabled: e.target.checked })}
                        className={check}
                    />
                    Chime when a session runs out of time
                </label>
            </div>
        </section>
    );
}
