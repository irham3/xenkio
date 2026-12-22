'use client';

/** The calendar page the answer falls on, with the day ringed. */
export function MonthPage({ date, daysInMonth }: { date: Date; daysInMonth: number }) {
    const first = new Date(date);
    first.setUTCDate(1);
    // Weeks start on Monday, as ISO week numbers do
    const lead = (first.getUTCDay() + 6) % 7;
    const day = date.getUTCDate();
    const month = date.toLocaleDateString('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' });

    return (
        <figure className="theme-fixed mt-8 max-w-sm bg-[#fffdf6] p-4 text-[#0a1a2a] shadow-soft">
            <figcaption className="mb-2 text-lg font-semibold">{month}</figcaption>
            <div aria-hidden="true" className="grid grid-cols-7 gap-y-1 text-center tabular-nums">
                {['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'].map((name) => (
                    <span key={name} className="text-gray-600">
                        {name}
                    </span>
                ))}
                {Array.from({ length: lead }, (_, i) => (
                    <span key={`lead-${i}`} />
                ))}
                {Array.from({ length: daysInMonth }, (_, i) => i + 1).map((value) => (
                    <span
                        key={value}
                        className={
                            value === day
                                ? 'mx-auto size-8 rounded-full bg-[#ffd84d] leading-8 font-semibold ring-2 ring-[#0a1a2a]'
                                : 'leading-8'
                        }
                    >
                        {value}
                    </span>
                ))}
            </div>
        </figure>
    );
}
