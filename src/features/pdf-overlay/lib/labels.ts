export type NumberFormat = 'n' | 'page-n' | 'n-of-total' | 'page-n-of-total' | 'roman-lower' | 'roman-upper' | 'custom';

const ROMAN: [number, string][] = [
    [1000, 'M'],
    [900, 'CM'],
    [500, 'D'],
    [400, 'CD'],
    [100, 'C'],
    [90, 'XC'],
    [50, 'L'],
    [40, 'XL'],
    [10, 'X'],
    [9, 'IX'],
    [5, 'V'],
    [4, 'IV'],
    [1, 'I'],
];

/** Roman numerals for 1 to 3999; other numbers stay as digits. */
export function toRoman(value: number): string {
    if (!Number.isInteger(value) || value < 1 || value > 3999) return String(value);
    let rest = value;
    let out = '';
    for (const [amount, letters] of ROMAN) {
        while (rest >= amount) {
            out += letters;
            rest -= amount;
        }
    }
    return out;
}

export interface LabelContext {
    /** Number shown on this page. */
    n: number;
    /** Number shown on the last numbered page. */
    total: number;
    /** File name without its extension. */
    file: string;
    /** Today's date, already formatted. */
    date: string;
}

/** Replaces {n}, {total}, {file} and {date}; unknown braces are left as typed. */
export function fillTemplate(template: string, context: LabelContext): string {
    return template.replace(/\{(n|total|file|date)\}/gi, (_, token: string) => {
        const key = token.toLowerCase() as keyof LabelContext;
        return String(context[key]);
    });
}

export function numberLabel(format: NumberFormat, context: LabelContext, custom = ''): string {
    const { n, total } = context;
    switch (format) {
        case 'page-n':
            return `Page ${n}`;
        case 'n-of-total':
            return `${n} of ${total}`;
        case 'page-n-of-total':
            return `Page ${n} of ${total}`;
        case 'roman-lower':
            return toRoman(n).toLowerCase();
        case 'roman-upper':
            return toRoman(n);
        case 'custom':
            return fillTemplate(custom, context);
        default:
            return String(n);
    }
}

/** Bates number: prefix, counter padded with zeros to `digits`, suffix. */
export function batesLabel(prefix: string, counter: number, digits: number, suffix = ''): string {
    return `${prefix}${String(counter).padStart(digits, '0')}${suffix}`;
}

/** Today's date as the visitor's locale writes it, or ISO when that uses characters a standard font lacks. */
export function todayLabel(now = new Date(), locale?: string): string {
    const formatted = new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short', year: 'numeric' }).format(now);
    if (/^[\x20-\x7e -ÿ]*$/.test(formatted)) return formatted.replace(/ /g, ' ');
    const pad = (value: number) => String(value).padStart(2, '0');
    return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

export function baseName(fileName: string): string {
    const dot = fileName.lastIndexOf('.');
    return dot > 0 ? fileName.slice(0, dot) : fileName;
}
