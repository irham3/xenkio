import { Progress } from '@/components/ui/progress';
import type { Activity } from '../hooks/use-auto-trim';

export function ActivityLine({ activity, onCancel }: { activity: Activity; onCancel: () => void }) {
    const percent = Math.round(activity.progress * 100);
    return (
        <div className="space-y-2" role="status" aria-live="polite">
            <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
                <p className="min-w-0 flex-1 text-ink">
                    {activity.label} <span className="text-gray-600 tabular-nums">{percent}%</span>
                </p>
                <button type="button" className="btn-secondary" onClick={onCancel}>
                    Cancel
                </button>
            </div>
            <Progress
                value={percent}
                className="h-2"
                role="progressbar"
                aria-label="Progress"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={percent}
            />
        </div>
    );
}
