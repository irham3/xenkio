import { useState, useCallback, useMemo, useEffect } from 'react';
import { toast } from 'sonner';
import {
    InvoiceData,
    InvoiceItem,
    CompanyInfo,
    ClientInfo,
    InvoiceSettings,
    InvoiceColors,
    DEFAULT_COLORS,
    TEMPLATE_OPTIONS,
} from '../types';
import { calculateTotals, createEmptyItem } from '../lib/invoice-utils';
import { createDraft, loadDraft, saveDraft } from '../lib/draft';

export function useInvoiceGenerator() {
    // The component is client-only (ssr: false), so reading storage during init cannot cause a hydration mismatch.
    const [initial] = useState(loadDraft);
    const [invoiceNumber, setInvoiceNumber] = useState(initial.invoiceNumber);
    const [issueDate, setIssueDate] = useState(initial.issueDate);
    const [dueDate, setDueDate] = useState(initial.dueDate);
    const [company, setCompany] = useState<CompanyInfo>(initial.company);
    const [client, setClient] = useState<ClientInfo>(initial.client);
    const [items, setItems] = useState<InvoiceItem[]>(initial.items);
    const [notes, setNotes] = useState(initial.notes);
    const [settings, setSettings] = useState<InvoiceSettings>(initial.settings);

    const totals = useMemo(() => calculateTotals(items, settings), [items, settings]);

    const activeColors = useMemo((): InvoiceColors => {
        if (settings.useCustomColors) {
            return settings.customColors;
        }
        const template = TEMPLATE_OPTIONS.find((t) => t.value === settings.template);
        return template?.colors || DEFAULT_COLORS;
    }, [settings.useCustomColors, settings.customColors, settings.template]);

    const updateCompany = useCallback((updates: Partial<CompanyInfo>) => {
        setCompany((prev) => ({ ...prev, ...updates }));
    }, []);

    const updateClient = useCallback((updates: Partial<ClientInfo>) => {
        setClient((prev) => ({ ...prev, ...updates }));
    }, []);

    const setLogo = useCallback((logoBase64: string | undefined) => {
        setCompany((prev) => ({ ...prev, logo: logoBase64 }));
    }, []);

    const addItem = useCallback(() => {
        setItems((prev) => [...prev, createEmptyItem()]);
    }, []);

    const removeItem = useCallback((id: string) => {
        setItems((prev) => {
            if (prev.length <= 1) return prev;
            return prev.filter((item) => item.id !== id);
        });
    }, []);

    const updateItem = useCallback((id: string, updates: Partial<InvoiceItem>) => {
        setItems((prev) => prev.map((item) => (item.id === id ? { ...item, ...updates } : item)));
    }, []);

    const updateSettings = useCallback((updates: Partial<InvoiceSettings>) => {
        setSettings((prev) => {
            const newSettings = { ...prev, ...updates };

            if (updates.template && !newSettings.useCustomColors) {
                const template = TEMPLATE_OPTIONS.find((t) => t.value === updates.template);
                if (template) {
                    newSettings.customColors = template.colors;
                }
            }

            return newSettings;
        });
    }, []);

    const updateCustomColors = useCallback((updates: Partial<InvoiceColors>) => {
        setSettings((prev) => ({
            ...prev,
            customColors: { ...prev.customColors, ...updates },
            useCustomColors: true,
        }));
    }, []);

    const resetInvoice = useCallback(() => {
        const fresh = createDraft();
        setInvoiceNumber(fresh.invoiceNumber);
        setIssueDate(fresh.issueDate);
        setDueDate(fresh.dueDate);
        setCompany(fresh.company);
        setClient(fresh.client);
        setItems(fresh.items);
        setNotes(fresh.notes);
        setSettings(fresh.settings);
    }, []);

    const invoiceData = useMemo(
        (): InvoiceData => ({ invoiceNumber, issueDate, dueDate, company, client, items, notes, settings }),
        [invoiceNumber, issueDate, dueDate, company, client, items, notes, settings],
    );

    // An invoice nobody has changed is not a draft yet.
    const [untouched] = useState(invoiceData);
    useEffect(() => {
        if (invoiceData !== untouched && !saveDraft(invoiceData)) {
            toast.warning('This browser cannot save your draft. Download the PDF before leaving.', {
                id: 'invoice-draft',
            });
        }
    }, [invoiceData, untouched]);

    return {
        invoiceData,
        totals,
        activeColors,
        setInvoiceNumber,
        setIssueDate,
        setDueDate,
        updateCompany,
        updateClient,
        setLogo,
        addItem,
        removeItem,
        updateItem,
        setNotes,
        updateSettings,
        updateCustomColors,
        resetInvoice,
    };
}
