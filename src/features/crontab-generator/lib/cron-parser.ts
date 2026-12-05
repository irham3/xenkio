// Five-field cron expressions with Vixie cron semantics.
const FIELDS = [
    { min: 0, max: 59 },
    { min: 0, max: 23 },
    { min: 1, max: 31 },
    { min: 1, max: 12, names: ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'] },
    // 7 is accepted as a second spelling of Sunday.
    { min: 0, max: 7, names: ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'] },
];

const MACROS: Record<string, string> = {
    '@yearly': '0 0 1 1 *',
    '@annually': '0 0 1 1 *',
    '@monthly': '0 0 1 * *',
    '@weekly': '0 0 * * 0',
    '@daily': '0 0 * * *',
    '@midnight': '0 0 * * *',
    '@hourly': '0 * * * *',
};

const MONTH_NAMES = [
    'January',
    'February',
    'March',
    'April',
    'May',
    'June',
    'July',
    'August',
    'September',
    'October',
    'November',
    'December',
];
const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
// Long enough to reach the next February 29, including across a skipped leap year.
const SEARCH_DAYS = 366 * 9;

interface ParsedCron {
    tokens: string[];
    minutes: number[];
    hours: number[];
    days: Set<number>;
    months: Set<number>;
    weekdays: Set<number>;
}

function parseValue(text: string, { min, max, names }: (typeof FIELDS)[number]): number | null {
    const named = names?.indexOf(text.toLowerCase()) ?? -1;
    if (named >= 0) return named + min;
    if (!/^\d+$/.test(text)) return null;
    const value = Number(text);
    return value >= min && value <= max ? value : null;
}

function parseField(token: string, spec: (typeof FIELDS)[number]): number[] | null {
    const values = new Set<number>();
    for (const part of token.split(',')) {
        const match = /^(\*|[a-z0-9]+(?:-[a-z0-9]+)?)(?:\/(\d+))?$/i.exec(part);
        if (!match) return null;
        const [, base, stepText] = match;
        const step = stepText === undefined ? 1 : Number(stepText);
        const [first, last] = base.split('-');
        const start = base === '*' ? spec.min : parseValue(first, spec);
        let end = spec.max;
        if (base !== '*') {
            // "5/10" means from 5 to the end of the field.
            const parsedEnd = last === undefined ? (stepText === undefined ? start : spec.max) : parseValue(last, spec);
            if (parsedEnd === null) return null;
            end = parsedEnd;
        }
        if (start === null || step < 1 || start > end) return null;
        for (let value = start; value <= end; value += step) values.add(value);
    }
    return [...values].sort((a, b) => a - b);
}

export function parseCron(expression: string): ParsedCron | null {
    const trimmed = expression.trim();
    const tokens = (MACROS[trimmed.toLowerCase()] ?? trimmed).split(/\s+/);
    if (tokens.length !== 5) return null;

    const [minutes, hours, days, months, weekdays] = tokens.map((token, i) => parseField(token, FIELDS[i]));
    if (!minutes || !hours || !days || !months || !weekdays) return null;

    return {
        tokens,
        minutes,
        hours,
        days: new Set(days),
        months: new Set(months),
        weekdays: new Set(weekdays.map((day) => day % 7)),
    };
}

export function nextExecutions(expression: string, count: number, from = new Date(), utc = false): Date[] {
    const cron = parseCron(expression);
    if (!cron) return [];

    // When both day fields are restricted, either one matching is enough.
    const eitherDay = !cron.tokens[2].startsWith('*') && !cron.tokens[4].startsWith('*');
    const year = utc ? from.getUTCFullYear() : from.getFullYear();
    const month = utc ? from.getUTCMonth() : from.getMonth();
    const date = utc ? from.getUTCDate() : from.getDate();
    const results: Date[] = [];

    for (let offset = 0; offset < SEARCH_DAYS; offset++) {
        // Calendar arithmetic is done in UTC so that daylight saving cannot skip a day.
        const day = new Date(Date.UTC(year, month, date + offset));
        if (!cron.months.has(day.getUTCMonth() + 1)) continue;
        const byDate = cron.days.has(day.getUTCDate());
        const byWeekday = cron.weekdays.has(day.getUTCDay());
        if (eitherDay ? !(byDate || byWeekday) : !(byDate && byWeekday)) continue;

        for (const hour of cron.hours) {
            for (const minute of cron.minutes) {
                const parts = [day.getUTCFullYear(), day.getUTCMonth(), day.getUTCDate(), hour, minute] as const;
                const run = utc ? new Date(Date.UTC(...parts)) : new Date(...parts);
                // A local time inside the spring-forward gap does not exist.
                if (run <= from || (!utc && run.getHours() !== hour)) continue;
                results.push(run);
                if (results.length === count) return results;
            }
        }
    }
    return results;
}

const joinList = (items: string[]) =>
    items.length > 1 ? `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}` : items[0];

function describeList(token: string, unit: string, name: (value: string) => string): string {
    return joinList(
        token.split(',').map((part) => {
            const [base, step] = part.split('/');
            const [start, end] = base.split('-');
            const range = base === '*' ? '' : end === undefined ? name(start) : `${name(start)} through ${name(end)}`;
            if (step === undefined) return range;
            const every = `every ${step === '1' ? unit : `${step} ${unit}s`}`;
            if (base === '*') return every;
            return end === undefined ? `${every} starting at ${name(start)}` : `${every} from ${range}`;
        }),
    );
}

const nameFrom = (names: string[], offset: number) => (value: string) => {
    const index = /^\d+$/.test(value)
        ? Number(value) - offset
        : names.findIndex((name) => name.toLowerCase().startsWith(value.toLowerCase()));
    return names[index % names.length] ?? value;
};

const clockTime = (hour: number, minute: number) =>
    `${hour % 12 || 12}:${String(minute).padStart(2, '0')} ${hour < 12 ? 'AM' : 'PM'}`;

function describeTime({ tokens: [minute, hour], minutes, hours }: ParsedCron): string {
    const isPlain = (token: string) => /^\d+(,\d+)*$/.test(token);
    if (isPlain(minute) && isPlain(hour) && minutes.length === 1 && hours.length <= 6) {
        return `At ${joinList(hours.map((h) => clockTime(h, minutes[0])))}`;
    }
    const minuteText =
        minute === '*'
            ? 'Every minute'
            : minute.startsWith('*/')
              ? `Every ${minute.slice(2)} minutes`
              : `At minute ${describeList(minute, 'minute', String)}`;
    if (hour === '*') return minute.startsWith('*') ? minuteText : `${minuteText} of every hour`;
    if (hour.startsWith('*/')) return `${minuteText}, every ${hour.slice(2)} hours`;
    return `${minuteText}, during hour ${describeList(hour, 'hour', String)}`;
}

export function describeCron(expression: string): string {
    if (!expression.trim()) return 'Enter a cron expression';
    if (expression.trim().toLowerCase() === '@reboot') return 'Once, when the system starts';
    const cron = parseCron(expression);
    if (!cron) return 'Invalid cron expression';

    const [, , day, month, weekday] = cron.tokens;
    const dayParts: string[] = [];
    if (day !== '*') dayParts.push(`on day ${describeList(day, 'day', String)} of the month`);
    if (weekday !== '*') {
        dayParts.push(`on ${describeList(weekday, 'weekday', nameFrom(DAY_NAMES, 0))}`);
    }
    const eitherDay = !day.startsWith('*') && !weekday.startsWith('*');

    return [
        describeTime(cron),
        dayParts.join(eitherDay ? ' or ' : ' and '),
        month === '*' ? '' : `in ${describeList(month, 'month', nameFrom(MONTH_NAMES, 1))}`,
    ]
        .filter(Boolean)
        .join(', ');
}
