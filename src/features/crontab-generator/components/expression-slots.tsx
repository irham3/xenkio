const FIELD_NAMES = ['Minute', 'Hour', 'Day', 'Month', 'Weekday'];

/** The five fields of an expression, each in its own slot with its name under it. */
export function ExpressionSlots({ expression }: { expression: string }) {
    const parts = expression.trim().split(/\s+/).filter(Boolean);
    // A shorthand such as @daily is one word, so it has no fields to spread out.
    const fields = parts.length === 5 ? parts : null;

    if (!fields) {
        return <p className="font-mono text-3xl font-semibold break-all text-ink select-all">{expression || '?'}</p>;
    }

    return (
        <p className="theme-fixed grid grid-cols-5 gap-2 select-all">
            {fields.map((part, i) => (
                <span key={FIELD_NAMES[i]} className="min-w-0 text-center">
                    <span className="block border-2 border-[#0a1a2a] bg-[#fffdf6] px-1 py-3 font-mono text-2xl font-semibold break-all text-[#0a1a2a] shadow-[3px_3px_0_#0a1a2a]">
                        {part}
                    </span>{' '}
                    <span className="mt-1 inline-block bg-[#fffdf6] px-1 text-[#0a1a2a]">{FIELD_NAMES[i]}</span>
                </span>
            ))}
        </p>
    );
}
