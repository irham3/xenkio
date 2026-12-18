import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import type { Activity } from '../hooks/use-auto-trim';

export function ActivityLine({ activity, onCancel }: { activity: Activity; onCancel: () => void }) {
    const percent = Math.round(activity.progress * 100);
    return (
        <div className="space-y-2 rounded-lg border border-gray-200 bg-surface p-4" role="status" aria-live="polite">
            <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
                <p className="min-w-0 flex-1 text-sm text-ink">
                    {activity.label} <span className="font-mono text-xs text-gray-600 tabular-nums">{percent}%</span>
                </p>
                <Button size="sm" variant="outline" className="h-11" onClick={onCancel}>
                    Cancel
                </Button>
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
