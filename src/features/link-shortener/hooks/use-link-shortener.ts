'use client';

import { useCallback, useEffect, useReducer, useRef } from 'react';
import type { LinkShortenerState, ShortenedLink } from '../types';
import { shortenUrl, isValidUrl, isValidAlias, parseHistory } from '../lib/link-shortener-utils';

const HISTORY_KEY = 'link-shortener-history';
const MAX_HISTORY = 20;

type Action =
    | { type: 'SET_URL'; payload: string }
    | { type: 'SET_ALIAS'; payload: string }
    | { type: 'SHORTEN_START' }
    | { type: 'SHORTEN_SUCCESS'; payload: ShortenedLink }
    | { type: 'SHORTEN_ERROR'; payload: string }
    | { type: 'RESET_FORM' }
    | { type: 'DELETE_HISTORY'; payload: string }
    | { type: 'CLEAR_HISTORY' }
    | { type: 'LOAD_HISTORY'; payload: ShortenedLink[] };

function reducer(state: LinkShortenerState, action: Action): LinkShortenerState {
    switch (action.type) {
        case 'SET_URL':
            return { ...state, url: action.payload, error: null, result: null };
        case 'SET_ALIAS':
            return { ...state, alias: action.payload, error: null };
        case 'SHORTEN_START':
            return { ...state, status: 'loading', error: null, result: null };
        case 'SHORTEN_SUCCESS':
            return {
                ...state,
                status: 'success',
                result: action.payload.shortUrl,
                history: [action.payload, ...state.history].slice(0, MAX_HISTORY),
                alias: '',
            };
        case 'SHORTEN_ERROR':
            return { ...state, status: 'error', error: action.payload };
        case 'RESET_FORM':
            return { ...state, url: '', alias: '', status: 'idle', error: null, result: null };
        case 'DELETE_HISTORY':
            return { ...state, history: state.history.filter((item) => item.id !== action.payload) };
        case 'CLEAR_HISTORY':
            return { ...state, history: [] };
        case 'LOAD_HISTORY':
            return { ...state, history: action.payload, historyLoaded: true };
    }
}

const initialState: LinkShortenerState = {
    url: '',
    alias: '',
    status: 'idle',
    error: null,
    result: null,
    history: [],
    historyLoaded: false,
};

export function useLinkShortener() {
    const [state, dispatch] = useReducer(reducer, initialState);
    const abortRef = useRef<AbortController | null>(null);

    useEffect(() => {
        let stored: string | null = null;
        try {
            stored = localStorage.getItem(HISTORY_KEY);
        } catch {
            // Storage blocked: history stays in memory only.
        }
        dispatch({ type: 'LOAD_HISTORY', payload: parseHistory(stored) });
        return () => abortRef.current?.abort();
    }, []);

    useEffect(() => {
        if (!state.historyLoaded) return;
        try {
            localStorage.setItem(HISTORY_KEY, JSON.stringify(state.history));
        } catch {
            // Storage blocked or full: history stays in memory only.
        }
    }, [state.history, state.historyLoaded]);

    const setUrl = useCallback((url: string) => {
        dispatch({ type: 'SET_URL', payload: url });
    }, []);

    const setAlias = useCallback((alias: string) => {
        dispatch({ type: 'SET_ALIAS', payload: alias });
    }, []);

    const shorten = useCallback(async () => {
        if (state.status === 'loading') return;
        const url = state.url.trim();
        const alias = state.alias.trim();

        if (!isValidUrl(url)) {
            dispatch({
                type: 'SHORTEN_ERROR',
                payload: 'Enter a full http:// or https:// URL without a username or password in it.',
            });
            return;
        }

        if (alias && !isValidAlias(alias)) {
            dispatch({
                type: 'SHORTEN_ERROR',
                payload: 'Custom alias must be 5 to 30 characters: letters, numbers or underscore.',
            });
            return;
        }

        dispatch({ type: 'SHORTEN_START' });
        const controller = new AbortController();
        abortRef.current = controller;

        try {
            const shortUrl = await shortenUrl(url, alias, controller.signal);
            if (controller.signal.aborted) return;
            dispatch({
                type: 'SHORTEN_SUCCESS',
                payload: { id: crypto.randomUUID(), originalUrl: url, shortUrl, createdAt: Date.now() },
            });
        } catch (err) {
            if (controller.signal.aborted) return;
            const message = err instanceof Error ? err.message : 'Shortening failed. Please try again.';
            dispatch({ type: 'SHORTEN_ERROR', payload: message });
        }
    }, [state.status, state.url, state.alias]);

    const resetForm = useCallback(() => {
        dispatch({ type: 'RESET_FORM' });
    }, []);

    const deleteHistory = useCallback((id: string) => {
        dispatch({ type: 'DELETE_HISTORY', payload: id });
    }, []);

    const clearHistory = useCallback(() => {
        dispatch({ type: 'CLEAR_HISTORY' });
    }, []);

    return { state, setUrl, setAlias, shorten, resetForm, deleteHistory, clearHistory };
}
