import { CronConfig, CronField, CronFieldMeta, CronPreset } from '../types';

export const CRON_FIELD_META: Record<string, CronFieldMeta> = {
    minute: { name: 'minute', label: 'Minute', min: 0, max: 59 },
    hour: { name: 'hour', label: 'Hour', min: 0, max: 23 },
    dayOfMonth: { name: 'dayOfMonth', label: 'Day of Month', min: 1, max: 31 },
    month: {
        name: 'month',
        label: 'Month',
        min: 1,
        max: 12,
        displayLabels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
    },
    dayOfWeek: {
        name: 'dayOfWeek',
        label: 'Day of Week',
        min: 0,
        max: 6,
        displayLabels: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
    },
};

export const CRON_PRESETS: CronPreset[] = [
    { label: 'Every minute', expression: '* * * * *', description: 'Runs every minute' },
    { label: 'Every 5 minutes', expression: '*/5 * * * *', description: 'Runs every 5 minutes' },
    { label: 'Every 15 minutes', expression: '*/15 * * * *', description: 'Runs every 15 minutes' },
    { label: 'Every 30 minutes', expression: '*/30 * * * *', description: 'Runs every 30 minutes' },
    { label: 'Every hour', expression: '0 * * * *', description: 'Runs at the start of every hour' },
    { label: 'Every 6 hours', expression: '0 */6 * * *', description: 'Runs every 6 hours' },
    { label: 'Every 12 hours', expression: '0 */12 * * *', description: 'Runs every 12 hours' },
    { label: 'Daily at midnight', expression: '0 0 * * *', description: 'Runs daily at 00:00' },
    { label: 'Daily at noon', expression: '0 12 * * *', description: 'Runs daily at 12:00' },
    { label: 'Weekly (Sunday)', expression: '0 0 * * 0', description: 'Runs every Sunday at midnight' },
    { label: 'Weekly (Monday)', expression: '0 0 * * 1', description: 'Runs every Monday at midnight' },
    { label: 'Monthly', expression: '0 0 1 * *', description: 'Runs on the 1st of every month at midnight' },
    { label: 'Yearly', expression: '0 0 1 1 *', description: 'Runs on January 1st at midnight' },
    { label: 'Weekdays only', expression: '0 9 * * 1-5', description: 'Runs at 9:00 AM on weekdays' },
    { label: 'Weekends only', expression: '0 10 * * 0,6', description: 'Runs at 10:00 AM on weekends' },
];

export function getDefaultConfig(): CronConfig {
    return {
        minute: { type: 'every', values: [] },
        hour: { type: 'every', values: [] },
        dayOfMonth: { type: 'every', values: [] },
        month: { type: 'every', values: [] },
        dayOfWeek: { type: 'every', values: [] },
    };
}

export function cronFieldToString(field: CronField, meta: CronFieldMeta): string {
    switch (field.type) {
        case 'every':
            return '*';
        case 'specific':
            if (field.values.length === 0) return '*';
            return [...field.values].sort((a, b) => a - b).join(',');
        case 'range':
            return `${field.rangeStart ?? meta.min}-${field.rangeEnd ?? meta.max}`;
        case 'step':
            return `*/${field.stepValue ?? 1}`;
        default:
            return '*';
    }
}

export function configToExpression(config: CronConfig): string {
    const parts = [
        cronFieldToString(config.minute, CRON_FIELD_META.minute),
        cronFieldToString(config.hour, CRON_FIELD_META.hour),
        cronFieldToString(config.dayOfMonth, CRON_FIELD_META.dayOfMonth),
        cronFieldToString(config.month, CRON_FIELD_META.month),
        cronFieldToString(config.dayOfWeek, CRON_FIELD_META.dayOfWeek),
    ];
    return parts.join(' ');
}

function parseFieldToken(token: string, meta: CronFieldMeta): CronField {
    if (token === '*') {
        return { type: 'every', values: [] };
    }

    if (token.startsWith('*/')) {
        const step = parseInt(token.slice(2), 10);
        if (!isNaN(step) && step >= 1) {
            return { type: 'step', values: [], stepValue: step };
        }
    }

    if (token.includes('-') && !token.includes(',')) {
        const [startStr, endStr] = token.split('-');
        const start = parseInt(startStr, 10);
        const end = parseInt(endStr, 10);
        if (!isNaN(start) && !isNaN(end) && start >= meta.min && end <= meta.max) {
            return { type: 'range', values: [], rangeStart: start, rangeEnd: end };
        }
    }

    if (token.includes(',') || /^\d+$/.test(token)) {
        const values = token
            .split(',')
            .map((v) => parseInt(v.trim(), 10))
            .filter((v) => !isNaN(v));
        if (values.length > 0) {
            return { type: 'specific', values };
        }
    }

    return { type: 'every', values: [] };
}

export function expressionToConfig(expression: string): CronConfig | null {
    const parts = expression.trim().split(/\s+/);
    if (parts.length !== 5) return null;

    const fields: (keyof CronConfig)[] = ['minute', 'hour', 'dayOfMonth', 'month', 'dayOfWeek'];
    const config = getDefaultConfig();

    for (let i = 0; i < 5; i++) {
        config[fields[i]] = parseFieldToken(parts[i], CRON_FIELD_META[fields[i]]);
    }

    return config;
}
