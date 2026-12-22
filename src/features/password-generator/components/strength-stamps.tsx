import type { PasswordStrength } from '../types';

/** Four squares, one inked for each point of strength, with the verdict in words beside them. */
export function StrengthStamps({ strength }: { strength: PasswordStrength }) {
    return (
        <span className="flex items-center gap-1.5" aria-hidden="true">
            {[1, 2, 3, 4].map((point) => (
                <span
                    key={point}
                    className={`size-4 border-2 border-current ${point <= strength.score ? 'bg-current' : ''}`}
                />
            ))}
        </span>
    );
}
