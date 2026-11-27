'use client';

import { useState, useCallback, useMemo } from 'react';
import { toast } from 'sonner';
import {
    UnitCategory,
    ConversionHistoryItem,
    ConversionResult,
} from '../types';
import {
    getCategoryById,
    getUnitById,
    generateConversionId,
    getDefaultUnitsForCategory,
} from '../lib/unit-utils';
import { convertValue, formatResult, parseInputValue } from '../lib/convert';
import { useLocalStorage } from '@/hooks/use-local-storage';

const MAX_HISTORY_ITEMS = 10;
// Must be a stable reference: useLocalStorage re-reads whenever it changes.
const EMPTY_HISTORY: ConversionHistoryItem[] = [];

export function useUnitConverter() {
    // Initialize with length category and default units
    const [category, setCategory] = useState<UnitCategory>('length');
    const [fromUnit, setFromUnit] = useState<string>('m');
    const [toUnit, setToUnit] = useState<string>('ft');
    const [inputValue, setInputValue] = useState<string>('1');
    const [copiedField, setCopiedField] = useState<string | null>(null);

    // Use the existing localStorage hook for history
    const [storedHistory, setHistory] = useLocalStorage<ConversionHistoryItem[]>(
        'unit-converter-history',
        EMPTY_HISTORY
    );

    // Stored data can be stale or edited: keep only entries whose units still exist.
    const history = useMemo(
        () =>
            Array.isArray(storedHistory)
                ? storedHistory.filter(
                      (item) =>
                          Number.isFinite(item?.fromValue) &&
                          Number.isFinite(item.toValue) &&
                          getUnitById(item.category, item.fromUnit) &&
                          getUnitById(item.category, item.toUnit)
                  )
                : EMPTY_HISTORY,
        [storedHistory]
    );

    // Calculate result using useMemo instead of useEffect
    const result = useMemo<ConversionResult | null>(() => {
        const numValue = parseInputValue(inputValue);
        if (numValue === null) {
            return null;
        }

        const from = getUnitById(category, fromUnit);
        const to = getUnitById(category, toUnit);

        if (!from || !to) {
            return null;
        }

        const converted = convertValue(numValue, from, to);
        return Number.isFinite(converted) ? formatResult(converted) : null;
    }, [category, fromUnit, toUnit, inputValue]);

    const currentCategory = useMemo(
        () => getCategoryById(category),
        [category]
    );

    const availableUnits = useMemo(
        () => currentCategory?.units || [],
        [currentCategory]
    );

    const allResults = useMemo(() => {
        const numValue = parseInputValue(inputValue);
        const from = getUnitById(category, fromUnit);
        if (numValue === null || !from) return [];

        return availableUnits.map((unit) => ({
            unit,
            formatted: formatResult(convertValue(numValue, from, unit)).formatted,
        }));
    }, [availableUnits, category, fromUnit, inputValue]);

    const isBelowAbsoluteZero = useMemo(() => {
        const numValue = parseInputValue(inputValue);
        const from = getUnitById(category, fromUnit);
        const kelvin = getUnitById('temperature', 'k');
        if (category !== 'temperature' || numValue === null || !from || !kelvin) return false;
        return convertValue(numValue, from, kelvin) < 0;
    }, [category, fromUnit, inputValue]);

    const handleCategoryChange = useCallback(
        (newCategory: UnitCategory) => {
            setCategory(newCategory);
            const defaults = getDefaultUnitsForCategory(newCategory);
            setFromUnit(defaults.from);
            setToUnit(defaults.to);
            // Keep the input value, or reset to 1 if empty
            if (!inputValue || inputValue.trim() === '') {
                setInputValue('1');
            }
        },
        [inputValue]
    );

    const handleSwapUnits = useCallback(() => {
        setFromUnit(toUnit);
        setToUnit(fromUnit);
    }, [fromUnit, toUnit]);

    const handleAddToHistory = useCallback(() => {
        if (!result) return;

        const numValue = parseInputValue(inputValue);
        if (numValue === null) return;

        const newItem: ConversionHistoryItem = {
            id: generateConversionId(),
            fromValue: numValue,
            fromUnit,
            toValue: result.value,
            toUnit,
            category,
            timestamp: Date.now(),
        };

        setHistory((prev) => {
            const filtered = prev.filter(
                (item) =>
                    !(
                        item.fromValue === newItem.fromValue &&
                        item.fromUnit === newItem.fromUnit &&
                        item.toUnit === newItem.toUnit &&
                        item.category === newItem.category
                    )
            );
            return [newItem, ...filtered].slice(0, MAX_HISTORY_ITEMS);
        });
    }, [result, inputValue, fromUnit, toUnit, category, setHistory]);

    const handleClearHistory = useCallback(() => {
        setHistory([]);
    }, [setHistory]);

    const handleHistoryItemClick = useCallback(
        (item: ConversionHistoryItem) => {
            setCategory(item.category);
            setFromUnit(item.fromUnit);
            setToUnit(item.toUnit);
            setInputValue(item.fromValue.toString());
        },
        []
    );

    const handleCopy = useCallback(
        async (text: string, field: string) => {
            try {
                await navigator.clipboard.writeText(text);
            } catch {
                toast.error('Could not copy to the clipboard');
                return;
            }
            setCopiedField(field);
            setTimeout(() => setCopiedField(null), 2000);
        },
        []
    );

    const getUnitSymbol = useCallback(
        (unitId: string) => {
            const unit = getUnitById(category, unitId);
            return unit?.symbol || unitId;
        },
        [category]
    );

    return {
        category,
        fromUnit,
        toUnit,
        inputValue,
        result,
        history,
        allResults,
        isBelowAbsoluteZero,
        copiedField,
        currentCategory,
        availableUnits,
        setCategory: handleCategoryChange,
        setFromUnit,
        setToUnit,
        setInputValue,
        swapUnits: handleSwapUnits,
        addToHistory: handleAddToHistory,
        clearHistory: handleClearHistory,
        onHistoryItemClick: handleHistoryItemClick,
        onCopy: handleCopy,
        getUnitSymbol,
    };
}
