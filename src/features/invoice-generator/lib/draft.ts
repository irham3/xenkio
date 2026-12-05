import {
    CompanyInfo,
    ClientInfo,
    CURRENCY_OPTIONS,
    DEFAULT_COLORS,
    DEFAULT_SETTINGS,
    InvoiceData,
    InvoiceItem,
    TEMPLATE_OPTIONS,
} from '../types';
import {
    clampNumber,
    createEmptyItem,
    generateInvoiceNumber,
    getDefaultDueDate,
    getTodayDate,
    MAX_QUANTITY,
    MAX_UNIT_PRICE,
} from './invoice-utils';

const STORAGE_KEY = 'xenkio:invoice-draft';

const DEFAULT_COMPANY: CompanyInfo = {
    name: '',
    address: '',
    email: '',
    phone: '',
    website: '',
    logo: '',
};

const DEFAULT_CLIENT: ClientInfo = {
    name: '',
    address: '',
    email: '',
    phone: '',
};

function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** Takes each saved field only when its type matches the default's. */
function restore<T extends object>(defaults: T, saved: unknown): T {
    if (!isRecord(saved)) return { ...defaults };
    const valid = Object.entries(defaults).map(([key, fallback]): [string, unknown] => {
        const value = saved[key];
        return [key, typeof value === typeof fallback ? value : fallback];
    });
    return Object.assign({}, defaults, Object.fromEntries(valid));
}

export function createDraft(): InvoiceData {
    return {
        invoiceNumber: generateInvoiceNumber(),
        issueDate: getTodayDate(),
        dueDate: getDefaultDueDate(),
        company: DEFAULT_COMPANY,
        client: DEFAULT_CLIENT,
        items: [createEmptyItem()],
        notes: '',
        settings: DEFAULT_SETTINGS,
    };
}

function restoreItem(saved: unknown): InvoiceItem {
    const item = restore(createEmptyItem(), saved);
    return {
        ...item,
        quantity: clampNumber(item.quantity, MAX_QUANTITY),
        unitPrice: clampNumber(item.unitPrice, MAX_UNIT_PRICE),
    };
}

export function parseDraft(json: string | null): InvoiceData {
    const fresh = createDraft();
    if (!json) return fresh;
    let saved: unknown;
    try {
        saved = JSON.parse(json);
    } catch {
        return fresh;
    }
    if (!isRecord(saved)) return fresh;

    const settings = restore(DEFAULT_SETTINGS, saved.settings);
    if (!CURRENCY_OPTIONS.some((c) => c.value === settings.currency)) settings.currency = DEFAULT_SETTINGS.currency;
    if (!TEMPLATE_OPTIONS.some((t) => t.value === settings.template)) settings.template = DEFAULT_SETTINGS.template;
    settings.customColors = restore(DEFAULT_COLORS, settings.customColors);

    const items = Array.isArray(saved.items) ? saved.items.map(restoreItem) : [];
    const company = restore(DEFAULT_COMPANY, saved.company);
    if (!company.logo?.startsWith('data:image/')) company.logo = '';

    return {
        ...restore(fresh, saved),
        company,
        client: restore(DEFAULT_CLIENT, saved.client),
        items: items.length > 0 ? items : fresh.items,
        settings,
    };
}

export function loadDraft(): InvoiceData {
    try {
        return parseDraft(localStorage.getItem(STORAGE_KEY));
    } catch {
        // Storage can be blocked entirely (private mode, site data disabled).
        return createDraft();
    }
}

/** Returns false when the browser refused to store the draft. */
export function saveDraft(draft: InvoiceData): boolean {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(draft));
        return true;
    } catch {
        return false;
    }
}
