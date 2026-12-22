import { Receipt } from '@/components/tools/worksheet';
import type { PasswordStrength } from '../lib/password-utils';

const LEVELS = ['Very weak', 'Weak', 'Fair', 'Strong', 'Very strong'];

/** The verdict and its figures, printed as a receipt. */
export function Verdict({ strength }: { strength: PasswordStrength }) {
    const typed = strength.metrics.length > 0;

    return (
        <Receipt
            label="Strength"
            value={typed ? LEVELS[strength.score] : '?'}
            rows={[
                { label: 'Time to crack', value: typed ? strength.crackTime : '-' },
                { label: 'Entropy', value: typed ? `${strength.entropy} bits` : '-' },
                { label: 'Score', value: typed ? `${strength.score}/4` : '-' },
                { label: 'Length', value: `${strength.metrics.length} chars` },
            ]}
        >
            {!typed && <p>Enter a password</p>}
            {strength.feedback.warning && <p className="bg-[#ffe08a] px-3 py-2">{strength.feedback.warning}</p>}
            {strength.feedback.suggestions.length > 0 && (
                <ul className="mt-3 list-disc space-y-1 pl-5">
                    {strength.feedback.suggestions.map((suggestion) => (
                        <li key={suggestion}>{suggestion}</li>
                    ))}
                </ul>
            )}
        </Receipt>
    );
}
