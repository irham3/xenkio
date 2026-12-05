import { Currency } from './types';

export const POPULAR_CURRENCIES: Currency[] = [
    { code: 'IDR', symbol: 'Rp', name: 'Rupiah', decimals: 0 },
    { code: 'USD', symbol: '$', name: 'US Dollar', decimals: 2 },
    { code: 'EUR', symbol: '€', name: 'Euro', decimals: 2 },
    { code: 'GBP', symbol: '£', name: 'British Pound', decimals: 2 },
    { code: 'JPY', symbol: '¥', name: 'Japanese Yen', decimals: 0 },
    { code: 'SGD', symbol: 'S$', name: 'Singapore Dollar', decimals: 2 },
    { code: 'MYR', symbol: 'RM', name: 'Malaysian Ringgit', decimals: 2 },
    { code: 'AUD', symbol: 'A$', name: 'Australian Dollar', decimals: 2 },
];

export const AVATAR_COLORS = [
    'bg-red-500',
    'bg-orange-500',
    'bg-amber-500',
    'bg-green-500',
    'bg-emerald-500',
    'bg-teal-500',
    'bg-cyan-500',
    'bg-blue-500',
    'bg-indigo-500',
    'bg-violet-500',
    'bg-purple-500',
    'bg-fuchsia-500',
    'bg-pink-500',
    'bg-rose-500',
];

export const DEFAULT_CURRENCY = POPULAR_CURRENCIES[0];
