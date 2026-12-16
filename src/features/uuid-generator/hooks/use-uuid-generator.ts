'use client';

import { useState, useCallback, useEffect } from 'react';
import { UUIDConfig, UUIDItem } from '../types';
import { generateUUID } from '../lib/uuid-utils';

const STORAGE_KEY = 'xenkio-uuid-history';
const MAX_HISTORY = 50;

const isUUIDItem = (item: unknown): item is UUIDItem =>
    typeof item === 'object' &&
    item !== null &&
    'id' in item &&
    typeof item.id === 'string' &&
    'value' in item &&
    typeof item.value === 'string' &&
    'version' in item &&
    typeof item.version === 'string' &&
    'timestamp' in item &&
    typeof item.timestamp === 'number';

function readHistory(): UUIDItem[] {
    try {
        const parsed: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]');
        return Array.isArray(parsed) ? parsed.filter(isUUIDItem).slice(0, MAX_HISTORY) : [];
    } catch {
        return [];
    }
}

export function useUUIDGenerator() {
    const [config, setConfig] = useState<UUIDConfig>({
        version: 'v4',
        count: 1,
        uppercase: false,
        hyphens: true,
        namespace: '6ba7b810-9dad-11d1-80b4-00c04fd430c8', // DNS
        name: 'xenkio.com',
    });

    const [uuids, setUuids] = useState<string[]>([]);
    const [history, setHistory] = useState<UUIDItem[]>([]);

    // Handle history persistence
    useEffect(() => {
        const saved = readHistory();
        const timer = setTimeout(() => setHistory(saved), 0);
        return () => clearTimeout(timer);
    }, []);

    // Save history to localStorage
    useEffect(() => {
        if (history.length === 0) return;
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(history));
        } catch {
            // Storage can be full or blocked; the history then lasts for this visit only.
        }
    }, [history]);

    const generate = useCallback(() => {
        const newUuids = generateUUID(config);
        setUuids(newUuids);

        const newHistoryItems: UUIDItem[] = newUuids.map((val) => ({
            id: crypto.randomUUID(),
            value: val,
            version: config.version,
            timestamp: Date.now(),
        }));

        setHistory((prev) => [...newHistoryItems, ...prev].slice(0, MAX_HISTORY));
    }, [config]);

    const updateConfig = (newConfig: Partial<UUIDConfig>) => {
        setConfig((prev) => ({ ...prev, ...newConfig }));
    };

    const clearHistory = () => {
        setHistory([]);
        try {
            localStorage.removeItem(STORAGE_KEY);
        } catch {
            // Storage can be blocked. The history on screen is cleared either way.
        }
    };

    return {
        config,
        uuids,
        history,
        generate,
        updateConfig,
        clearHistory,
    };
}
