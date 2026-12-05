import { PasswordStrength } from '../lib/password-utils';
import { cn } from '@/lib/utils';

interface StrengthVisualizationProps {
    strength: PasswordStrength;
}

export function StrengthVisualization({ strength }: StrengthVisualizationProps) {
    const levels = [
        { label: 'Very weak', bar: 'bg-error-600', badge: 'text-error-600 bg-error-50' },
        { label: 'Weak', bar: 'bg-error-500', badge: 'text-error-600 bg-error-50' },
        { label: 'Fair', bar: 'bg-amber-500', badge: 'text-amber-700 bg-amber-100' },
        { label: 'Strong', bar: 'bg-success-500', badge: 'text-success-700 bg-success-50' },
        { label: 'Very strong', bar: 'bg-success-600', badge: 'text-success-700 bg-success-100' },
    ];
    const hasInput = strength.metrics.length > 0;
    const level = levels[strength.score];
    const filled = hasInput ? Math.max(strength.score, 1) : 0;

    return (
        <div className="w-full space-y-2">
            <div className="flex justify-between items-center text-sm font-medium">
                <span className="text-gray-600">Strength</span>
                <span
                    className={cn(
                        'px-2 py-0.5 rounded-full text-xs font-semibold',
                        hasInput ? level.badge : 'text-gray-600 bg-gray-100',
                    )}
                >
                    {hasInput ? level.label : 'Enter a password'}
                </span>
            </div>

            <div className="h-2 w-full bg-gray-100 rounded-full overflow-hidden flex gap-1">
                {[0, 1, 2, 3].map((step) => (
                    <div
                        key={step}
                        className={cn(
                            'h-full flex-1 transition-[width] duration-500 ease-out rounded-full',
                            step < filled ? level.bar : 'bg-gray-200 opacity-50',
                        )}
                    />
                ))}
            </div>

            <div className="text-xs text-gray-400 mt-2">
                {strength.feedback.warning && (
                    <span className="text-error-600 font-medium block mb-1">{strength.feedback.warning}</span>
                )}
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
