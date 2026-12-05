import { BarcodeConfig, BarcodeFormat } from '../types';

const NUMERIC_FORMATS: ReadonlySet<BarcodeFormat> = new Set([
    'CODE128C',
    'EAN13',
    'EAN8',
    'UPC',
    'ITF14',
    'ITF',
    'MSI',
    'MSI10',
    'MSI11',
    'MSI1010',
    'MSI1110',
    'pharmacode',
]);

const DIGITS = /^\d+$/;

/** Numeric symbologies ignore spaces (people paste "4 006381 33393 1"); text ones keep them. */
export function normalizeBarcodeValue(format: BarcodeFormat, value: string): string {
    return NUMERIC_FORMATS.has(format) ? value.replace(/\s/g, '') : value;
}

/** GS1 mod-10 check digit for EAN-8/13, UPC-A and ITF-14 (weights 3,1,3,... from the right). */
export function gs1CheckDigit(body: string): number {
    let sum = 0;
    for (let i = 0; i < body.length; i++) {
        const digit = Number(body[body.length - 1 - i]);
        sum += i % 2 === 0 ? digit * 3 : digit;
    }
    return (10 - (sum % 10)) % 10;
}

function checkGs1(label: string, value: string, bodyLength: number): string | null {
    if (!DIGITS.test(value)) return `${label} accepts digits only (0-9).`;
    if (value.length !== bodyLength && value.length !== bodyLength + 1) {
        return `${label} needs ${bodyLength} digits (check digit added for you) or ${bodyLength + 1} digits (current: ${value.length}).`;
    }
    if (value.length === bodyLength + 1) {
        const expected = gs1CheckDigit(value.slice(0, bodyLength));
        if (Number(value[bodyLength]) !== expected) {
            return `${label} check digit should be ${expected}, not ${value[bodyLength]}.`;
        }
    }
    return null;
}

/** Returns a user-facing reason the value cannot be encoded, or null when it is valid. */
export function getBarcodeError(format: BarcodeFormat, value: string): string | null {
    if (!value) return 'Please enter a value.';

    switch (format) {
        case 'EAN13':
            return checkGs1('EAN-13', value, 12);
        case 'EAN8':
            return checkGs1('EAN-8', value, 7);
        case 'UPC':
            return checkGs1('UPC-A', value, 11);
        case 'ITF14':
            return checkGs1('ITF-14', value, 13);
        case 'ITF':
        case 'CODE128C':
            if (!DIGITS.test(value)) return `${format} accepts digits only (0-9).`;
            return value.length % 2 === 0
                ? null
                : `${format} needs an even number of digits (current: ${value.length}).`;
        case 'MSI':
        case 'MSI10':
        case 'MSI11':
        case 'MSI1010':
        case 'MSI1110':
            return DIGITS.test(value) ? null : 'MSI accepts digits only (0-9).';
        case 'pharmacode': {
            const n = Number(value);
            return DIGITS.test(value) && n >= 3 && n <= 131070
                ? null
                : 'Pharmacode must be a whole number from 3 to 131070.';
        }
        case 'CODE39':
        case 'CODE93':
            return /^[0-9A-Za-z\-. $/+%]+$/.test(value) ? null : `${format} supports A-Z, 0-9, space and - . $ / + %.`;
        case 'codabar':
            return /^[A-Da-d]?[0-9\-$:./+]+[A-Da-d]?$/.test(value)
                ? null
                : 'Codabar supports 0-9 and - $ : . / +, with optional A-D start/stop letters.';
        case 'CODE128A':
            return /^[ -_]+$/.test(value) ? null : 'CODE128A supports uppercase letters, digits and symbols only.';
        case 'CODE128':
        case 'CODE128B':
            return /^[ -~]+$/.test(value) ? null : `${format} supports printable ASCII characters only.`;
    }
}

export function toJsBarcodeOptions(config: BarcodeConfig) {
    return {
        format: config.format,
        width: config.width,
        height: config.height,
        displayValue: config.displayValue,
        fontOptions: config.fontOptions,
        font: config.font,
        textAlign: config.textAlign,
        textPosition: config.textPosition,
        textMargin: config.textMargin,
        fontSize: config.fontSize,
        background: config.background,
        lineColor: config.lineColor,
        margin: config.margin,
    };
}
