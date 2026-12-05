import { useState, useMemo, useCallback } from 'react';
import type { Person, SplitItem, SplitBillState, BillSummary } from '../types';
import { calculateBill } from '../lib/split-math';
import { DEFAULT_CURRENCY, AVATAR_COLORS } from '../constants';

const generateId = () => Math.random().toString(36).substring(2, 9);

export function useSplitBill() {
    const [state, setState] = useState<SplitBillState>({
        people: [],
        items: [],
        currency: DEFAULT_CURRENCY,
        taxPercentage: 0,
        serviceChargePercentage: 0,
        discountAmount: 0,
        paymentMethod: '',
        paymentAccountName: '',
        paymentAccountNumber: '',
    });

    const addPerson = useCallback((name: string) => {
        if (!name.trim()) return;
        const id = generateId();
        setState((prev) => {
            const newPerson: Person = {
                id,
                name: name.trim(),
                avatarColor: AVATAR_COLORS[prev.people.length % AVATAR_COLORS.length],
            };
            return { ...prev, people: [...prev.people, newPerson] };
        });
    }, []);

    const removePerson = useCallback((id: string) => {
        setState((prev) => ({
            ...prev,
            people: prev.people.filter((p) => p.id !== id),
            // Un-assign from all items when completely removed
            items: prev.items.map((item) => ({
                ...item,
                splitAmong: item.splitAmong.filter((personId) => personId !== id),
            })),
        }));
    }, []);

    const addItem = useCallback((item: Omit<SplitItem, 'id'>) => {
        setState((prev) => ({
            ...prev,
            items: [...prev.items, { ...item, id: generateId() }],
        }));
    }, []);

    const updateItem = useCallback((id: string, updates: Partial<SplitItem>) => {
        setState((prev) => ({
            ...prev,
            items: prev.items.map((item) => (item.id === id ? { ...item, ...updates } : item)),
        }));
    }, []);

    const removeItem = useCallback((id: string) => {
        setState((prev) => ({
            ...prev,
            items: prev.items.filter((item) => item.id !== id),
        }));
    }, []);

    const toggleItemPerson = useCallback((itemId: string, personId: string) => {
        setState((prev) => ({
            ...prev,
            items: prev.items.map((item) => {
                if (item.id === itemId) {
                    const isSelected = item.splitAmong.includes(personId);
                    return {
                        ...item,
                        splitAmong: isSelected
                            ? item.splitAmong.filter((id) => id !== personId)
                            : [...item.splitAmong, personId],
                    };
                }
                return item;
            }),
        }));
    }, []);

    const toggleAllPeopleForItem = useCallback((itemId: string, selectAll: boolean) => {
        setState((prev) => ({
            ...prev,
            items: prev.items.map((item) => {
                if (item.id === itemId) {
                    return {
                        ...item,
                        splitAmong: selectAll ? prev.people.map((p) => p.id) : [],
                    };
                }
                return item;
            }),
        }));
    }, []);

    const updateGlobalSettings = useCallback((updates: Partial<Omit<SplitBillState, 'people' | 'items'>>) => {
        setState((prev) => ({ ...prev, ...updates }));
    }, []);

    const summary = useMemo<BillSummary>(() => calculateBill(state), [state]);

    return {
        state,
        summary,
        addPerson,
        removePerson,
        addItem,
        updateItem,
        removeItem,
        toggleItemPerson,
        toggleAllPeopleForItem,
        updateGlobalSettings,
    };
}
