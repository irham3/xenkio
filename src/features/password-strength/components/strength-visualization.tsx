
import { PasswordStrength } from '../lib/password-utils';
import { cn } from '@/lib/utils';

interface StrengthVisualizationProps {
    strength: PasswordStrength;
}

export function StrengthVisualization({ strength }: StrengthVisualizationProps) {
    const levels = [
        { label: 'Very Weak', bar: 'bg-red-600', badge: 'text-red-800 bg-red-100' },
        { label: 'Weak', bar: 'bg-red-500', badge: 'text-red-700 bg-red-100' },
        { label: 'Fair', bar: 'bg-orange-500', badge: 'text-orange-700 bg-orange-100' },
        { label: 'Strong', bar: 'bg-yellow-500', badge: 'text-yellow-700 bg-yellow-100' },
        { label: 'Very Strong', bar: 'bg-green-500', badge: 'text-green-700 bg-green-100' },
    ];
    const hasInput = strength.metrics.length > 0;
    const level = levels[strength.score];
    const filled = hasInput ? Math.max(strength.score, 1) : 0;

    return (
        <div className="w-full space-y-2">
            <div className="flex justify-between items-center text-sm font-medium">
                <span className="text-gray-500">Strength</span>
                <span className={cn(
                    "px-2 py-0.5 rounded-full text-xs font-bold uppercase tracking-wider",
                    hasInput ? level.badge : "text-gray-500 bg-gray-100"
                )}>
                    {hasInput ? level.label : 'Enter Password'}
                </span>
            </div>

            <div className="h-2 w-full bg-gray-100 rounded-full overflow-hidden flex gap-1">
                {[0, 1, 2, 3].map((step) => (
                    <div
                        key={step}
                        className={cn(
                            "h-full flex-1 transition-all duration-500 ease-out rounded-full",
                            step < filled ? level.bar : "bg-gray-200 opacity-50"
                        )}
                    />
                ))}
            </div>

            <div className="text-xs text-gray-400 mt-2">
                {strength.feedback.warning && <span className="text-red-500 font-medium block mb-1">{strength.feedback.warning}</span>}
                {strength.feedback.suggestions.length > 0 && (
                    <ul className="list-disc list-inside space-y-1">
                        {strength.feedback.suggestions.map((s, i) => (
                            <li key={i}>{s}</li>
                        ))}
                    </ul>
                )}
            </div>
        </div>
    );
}
